-- Project ownership, private membership and archive state.
-- Existing projects keep their current audience: every workspace member gets a
-- ProjectMember row; the creator becomes owner, workspace owner/admin become admins.

CREATE TYPE "ProjectMemberRole" AS ENUM ('owner', 'admin', 'member');

ALTER TABLE "projects"
ADD COLUMN "owner_id" UUID,
ADD COLUMN "archived_at" TIMESTAMP(6);

UPDATE "projects" SET "owner_id" = "created_by";

-- A legacy creator might no longer be a workspace member. Do not leave such a
-- project ownerless: the current workspace owner becomes its owner.
UPDATE "projects" AS p
SET "owner_id" = w."owner_id"
FROM "workspaces" AS w
WHERE p."workspace_id" = w."id"
  AND NOT EXISTS (
    SELECT 1
    FROM "workspace_members" AS wm
    WHERE wm."workspace_id" = p."workspace_id"
      AND wm."user_id" = p."created_by"
  );

ALTER TABLE "projects" ALTER COLUMN "owner_id" SET NOT NULL;

ALTER TABLE "projects"
ADD CONSTRAINT "projects_owner_id_fkey"
FOREIGN KEY ("owner_id") REFERENCES "users"("id")
ON DELETE NO ACTION ON UPDATE NO ACTION;

CREATE INDEX "projects_owner_id_idx" ON "projects"("owner_id");
CREATE INDEX "projects_workspace_id_archived_at_idx" ON "projects"("workspace_id", "archived_at");

-- Remove stray legacy rows for users who are not workspace members: project
-- membership requires workspace membership.
DELETE FROM "project_members" AS pm
WHERE NOT EXISTS (
  SELECT 1
  FROM "projects" AS p
  JOIN "workspace_members" AS wm
    ON wm."workspace_id" = p."workspace_id"
   AND wm."user_id" = pm."user_id"
  WHERE p."id" = pm."project_id"
);

ALTER TABLE "project_members" ALTER COLUMN "role" DROP DEFAULT;

UPDATE "project_members"
SET "role" = 'member'
WHERE "role" IS NULL OR "role" NOT IN ('owner', 'admin', 'member');

ALTER TABLE "project_members"
ALTER COLUMN "role" TYPE "ProjectMemberRole"
USING "role"::"ProjectMemberRole";

ALTER TABLE "project_members"
ALTER COLUMN "role" SET DEFAULT 'member'::"ProjectMemberRole",
ALTER COLUMN "role" SET NOT NULL;

-- Backfill participants for all existing projects. The effective owner wins,
-- then workspace owner/admin, then everyone else as member.
INSERT INTO "project_members" ("id", "project_id", "user_id", "role", "joined_at")
SELECT
  gen_random_uuid(),
  p."id",
  wm."user_id",
  CASE
    WHEN wm."user_id" = p."owner_id" THEN 'owner'::"ProjectMemberRole"
    WHEN wm."user_id" = w."owner_id" OR wm."role" = 'admin' THEN 'admin'::"ProjectMemberRole"
    ELSE 'member'::"ProjectMemberRole"
  END,
  CURRENT_TIMESTAMP
FROM "projects" AS p
JOIN "workspaces" AS w ON w."id" = p."workspace_id"
JOIN "workspace_members" AS wm ON wm."workspace_id" = p."workspace_id"
ON CONFLICT ("project_id", "user_id")
DO UPDATE SET "role" = EXCLUDED."role";

CREATE INDEX "project_members_user_id_idx" ON "project_members"("user_id");
