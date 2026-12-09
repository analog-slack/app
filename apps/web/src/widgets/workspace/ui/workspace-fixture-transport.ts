import { initApiTransport } from '@packages/api';
import axios, { AxiosError, type InternalAxiosRequestConfig } from 'axios';

type Response = { status?: number; data?: unknown };

export function installWorkspaceTransport(
  reply: (request: InternalAxiosRequestConfig) => Response | Promise<Response>,
) {
  const client = axios.create({
    adapter: async (config) => {
      const { status = 200, data } = await reply(config);
      const response = { status, data, config, statusText: String(status), headers: {} };
      if (status >= 400)
        throw new AxiosError('Workspace request failed', undefined, config, undefined, response);
      return response;
    },
  });
  initApiTransport(async (config) => (await client.request(config)).data);
}
