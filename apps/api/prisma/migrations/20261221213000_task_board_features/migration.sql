-- AlterTable
ALTER TABLE "projects" ADD COLUMN "board_version" INTEGER NOT NULL DEFAULT 1;

-- AlterTable
ALTER TABLE "task_statuses" ADD COLUMN "key" VARCHAR(50);

-- Preserve a stable order for any tasks created before positions became required.
WITH ranked AS (
  SELECT
    "id",
    ROW_NUMBER() OVER (
      PARTITION BY "project_id", "status_id"
      ORDER BY "created_at" NULLS LAST, "id"
    ) - 1 AS "position"
  FROM "tasks"
)
UPDATE "tasks" AS task
SET "position" = ranked."position"
FROM ranked
WHERE task."id" = ranked."id" AND task."position" IS NULL;

-- AlterTable
ALTER TABLE "tasks" ALTER COLUMN "position" SET DEFAULT 0,
ALTER COLUMN "position" SET DATA TYPE INTEGER USING "position"::integer,
ALTER COLUMN "position" SET NOT NULL;

-- CreateTable
CREATE TABLE "task_tags" (
    "id" UUID NOT NULL,
    "project_id" UUID NOT NULL,
    "key" VARCHAR(50),
    "name" VARCHAR(50) NOT NULL,
    "position" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMP(6),

    CONSTRAINT "task_tags_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "task_tag_links" (
    "task_id" UUID NOT NULL,
    "tag_id" UUID NOT NULL,

    CONSTRAINT "task_tag_links_pkey" PRIMARY KEY ("task_id","tag_id")
);

-- CreateTable
CREATE TABLE "task_checklist_items" (
    "id" UUID NOT NULL,
    "task_id" UUID NOT NULL,
    "title" VARCHAR(255) NOT NULL,
    "done" BOOLEAN NOT NULL DEFAULT false,
    "position" INTEGER NOT NULL,

    CONSTRAINT "task_checklist_items_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "task_attachments" (
    "id" UUID NOT NULL,
    "task_id" UUID NOT NULL,
    "uploaded_by" UUID NOT NULL,
    "name" VARCHAR(255) NOT NULL,
    "size" INTEGER NOT NULL,
    "mime_type" VARCHAR(255) NOT NULL,
    "storage_key" VARCHAR(500) NOT NULL,
    "created_at" TIMESTAMP(6),

    CONSTRAINT "task_attachments_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "task_tags_project_id_position_idx" ON "task_tags"("project_id", "position");

-- CreateIndex
CREATE UNIQUE INDEX "task_tags_project_id_key_key" ON "task_tags"("project_id", "key");

-- CreateIndex
CREATE UNIQUE INDEX "task_tags_project_id_name_key" ON "task_tags"("project_id", "name");

-- CreateIndex
CREATE INDEX "task_tag_links_tag_id_idx" ON "task_tag_links"("tag_id");

-- CreateIndex
CREATE INDEX "task_checklist_items_task_id_position_idx" ON "task_checklist_items"("task_id", "position");

-- CreateIndex
CREATE UNIQUE INDEX "task_attachments_storage_key_key" ON "task_attachments"("storage_key");

-- CreateIndex
CREATE INDEX "task_attachments_task_id_created_at_idx" ON "task_attachments"("task_id", "created_at");

-- CreateIndex
CREATE UNIQUE INDEX "task_statuses_project_id_key_key" ON "task_statuses"("project_id", "key");

-- CreateIndex
CREATE INDEX "tasks_project_id_status_id_position_idx" ON "tasks"("project_id", "status_id", "position");

-- AddForeignKey
ALTER TABLE "task_tags" ADD CONSTRAINT "task_tags_project_id_fkey" FOREIGN KEY ("project_id") REFERENCES "projects"("id") ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "task_tag_links" ADD CONSTRAINT "task_tag_links_task_id_fkey" FOREIGN KEY ("task_id") REFERENCES "tasks"("id") ON DELETE CASCADE ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "task_tag_links" ADD CONSTRAINT "task_tag_links_tag_id_fkey" FOREIGN KEY ("tag_id") REFERENCES "task_tags"("id") ON DELETE CASCADE ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "task_checklist_items" ADD CONSTRAINT "task_checklist_items_task_id_fkey" FOREIGN KEY ("task_id") REFERENCES "tasks"("id") ON DELETE CASCADE ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "task_attachments" ADD CONSTRAINT "task_attachments_task_id_fkey" FOREIGN KEY ("task_id") REFERENCES "tasks"("id") ON DELETE CASCADE ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "task_attachments" ADD CONSTRAINT "task_attachments_uploaded_by_fkey" FOREIGN KEY ("uploaded_by") REFERENCES "users"("id") ON DELETE NO ACTION ON UPDATE NO ACTION;

-- Backfill default columns for projects created before statuses existed.
INSERT INTO "task_statuses" ("id", "project_id", "key", "name", "position", "is_default")
SELECT
  gen_random_uuid(),
  project."id",
  defaults."key",
  defaults."name",
  defaults."position",
  true
FROM "projects" AS project
CROSS JOIN (
  VALUES
    ('todo', 'Нужно сделать', 0),
    ('inProgress', 'В работе', 1),
    ('review', 'На проверке', 2),
    ('done', 'Готово', 3)
) AS defaults("key", "name", "position")
WHERE NOT EXISTS (
  SELECT 1 FROM "task_statuses" AS status WHERE status."project_id" = project."id"
);

-- Backfill the four built-in tags for every project.
INSERT INTO "task_tags" ("id", "project_id", "key", "name", "position", "created_at")
SELECT
  gen_random_uuid(),
  project."id",
  defaults."key",
  defaults."name",
  defaults."position",
  NOW()
FROM "projects" AS project
CROSS JOIN (
  VALUES
    ('design', 'Дизайн', 0),
    ('frontend', 'Фронтенд', 1),
    ('backend', 'Бэкенд', 2),
    ('research', 'Исследование', 3)
) AS defaults("key", "name", "position")
ON CONFLICT DO NOTHING;
