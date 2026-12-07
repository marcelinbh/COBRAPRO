import { TRPCError } from '@trpc/server';
import { createHash, timingSafeEqual } from 'node:crypto';
import { parse } from 'cookie';
import { z } from 'zod';
import { COOKIE_NAME } from '../../shared/const';
import {
  aplicar115InputSchema, consultar115InputSchema, consulta115Schema,
  closure115Schema, encerrar115InputSchema,
  cotar115InputSchema, hash115Schema, int32_115Schema, lista115Schema,
  listar115InputSchema, quote115Schema, result115Schema,
} from '../../shared/reconciliacao115';

export const facades115 = {
  listar: 'rpc_lista_reconciliacao115',
  cotar: 'rpc_cotar_reconciliacao115',
  aplicar: 'rpc_reconciliar_vinculo115',
  consultar: 'rpc_consultar_reconciliacao115',
  encerrar: 'rpc_encerrar_reconciliacao115',
} as const;

/** The router supplies only getSupabaseClientAsync's existing service_role client. */
export type Client115 = {
  rpc(name: typeof facades115[keyof typeof facades115], args: Record<string, unknown>): PromiseLike<{
    data: unknown;
    error: { code?: string } | null;
  }>;
};

const invalidInputMessage = 'Pedido de reconciliação inválido.';
const invalidResponseMessage = 'Resposta de reconciliação inválida. Preserve UUID e pedido; confira sem presumir rollback.';
const uncertainMessage = 'Reconciliação sem confirmação. Preserve a mesma UUID e pedido; confira ou repita somente o mesmo envio, sem presumir rollback.';

function input115<S extends z.ZodType>(schema: S, value: unknown): z.output<S> {
  const result = schema.safeParse(value);
  if (!result.success) throw new TRPCError({ code: 'BAD_REQUEST', message: invalidInputMessage });
  return result.data;
}

function response115<S extends z.ZodType>(schema: S, value: unknown): z.output<S> {
  const result = schema.safeParse(value);
  if (!result.success) throw new TRPCError({ code: 'INTERNAL_SERVER_ERROR', message: invalidResponseMessage });
  return result.data;
}

function assertResponse115(condition: boolean): asserts condition {
  if (!condition) throw new TRPCError({ code: 'INTERNAL_SERVER_ERROR', message: invalidResponseMessage });
}

/** Hash only of the cookie already authenticated by protectedProcedure; no token is returned. */
export function sessionScope115(uid: number, cookie: string | undefined): string {
  let token: string | undefined;
  try { token = parse(cookie ?? '')[COOKIE_NAME]; } catch { /* Fail closed without exposing headers. */ }
  if (!int32_115Schema.safeParse(uid).success || !token) {
    throw new TRPCError({ code: 'UNAUTHORIZED', message: 'Sessão de reconciliação indisponível.' });
  }
  return createHash('sha256').update(`journal115:${uid}:${token}`).digest('hex');
}

/** Must run before client acquisition and before every RPC, including reads and retries. */
export function conferirSessao115(uid: number, cookie: string | undefined, suppliedScope: string): void {
  const actual = sessionScope115(uid, cookie);
  if (!hash115Schema.safeParse(suppliedScope).success || !timingSafeEqual(Buffer.from(actual, 'hex'), Buffer.from(suppliedScope, 'hex'))) {
    throw new TRPCError({ code: 'CONFLICT', message: 'Sessão mudou. Preserve o journal anterior; nenhum envio autorizado.' });
  }
}

async function call115(client: Client115, kind: keyof typeof facades115, args: Record<string, unknown>): Promise<unknown> {
  let response;
  try { response = await client.rpc(facades115[kind], args); }
  catch { throw new TRPCError({ code: 'INTERNAL_SERVER_ERROR', message: uncertainMessage }); }
  if (!response || typeof response !== 'object' || Array.isArray(response) || !('data' in response) || !('error' in response)) {
    throw new TRPCError({ code: 'INTERNAL_SERVER_ERROR', message: invalidResponseMessage });
  }
  if (response.error !== null) {
    const code = response.error && typeof response.error === 'object' ? response.error.code : undefined;
    throw new TRPCError({
      code: code === '42501' ? 'FORBIDDEN'
        : ['22023', '22P02'].includes(code ?? '') ? 'BAD_REQUEST'
          : ['23505', '40001', '23514', '40P01'].includes(code ?? '') ? 'CONFLICT'
            : ['42883', '42P01', '42703', '55000', 'PGRST202', 'PGRST204', 'PGRST205', 'PGRST106'].includes(code ?? '') ? 'PRECONDITION_FAILED'
              : 'INTERNAL_SERVER_ERROR',
      message: uncertainMessage,
    });
  }
  return response.data;
}

export async function listar115(client: Client115, uid: number, input: unknown) {
  input115(int32_115Schema, uid);
  const value = input115(listar115InputSchema, input);
  const result = response115(lista115Schema, await call115(client, 'listar', {
    p_user_id: uid, p_offset: value.offset, p_limit: value.limit,
  }));
  assertResponse115(result.ownerId === uid && result.offset === value.offset && result.limit === value.limit);
  return result;
}

export async function cotar115(client: Client115, uid: number, input: unknown) {
  input115(int32_115Schema, uid);
  const value = input115(cotar115InputSchema, input);
  const result = response115(quote115Schema, await call115(client, 'cotar', {
    p_user_id: uid, p_contrato_id: value.contratoId, p_conta_id: value.contaId,
  }));
  assertResponse115(result.ownerId === uid && result.contratoId === value.contratoId && result.contaId === value.contaId);
  return result;
}

export async function aplicar115(client: Client115, uid: number, input: unknown) {
  input115(int32_115Schema, uid);
  const { intent } = input115(aplicar115InputSchema, input);
  const result = response115(result115Schema, await call115(client, 'aplicar', {
    p_user_id: uid,
    p_chave: intent.idempotencyKey,
    p_contrato_id: intent.contratoId,
    p_conta_id: intent.contaId,
    p_estado_hash: intent.estadoHash,
    p_motivo: intent.motivo,
    p_evidencia: intent.evidencia,
  }));
  assertResponse115(result.ownerId === uid && result.contratoId === intent.contratoId && result.contaId === intent.contaId);
  return result;
}

export async function encerrar115(client: Client115, uid: number, input: unknown) {
  input115(int32_115Schema, uid);
  const { intent } = input115(encerrar115InputSchema, input);
  const result = response115(closure115Schema, await call115(client, 'encerrar', {
    p_user_id: uid,
    p_chave: intent.idempotencyKey,
    p_contrato_id: intent.contratoId,
    p_conta_id: intent.contaId,
    p_estado_hash: intent.estadoHash,
    p_motivo: intent.motivo,
    p_evidencia: intent.evidencia,
  }));
  assertResponse115(result.ownerId === uid && (result.status !== 'confirmed' || (
    result.result.ownerId === uid && result.result.contratoId === intent.contratoId && result.result.contaId === intent.contaId
  )));
  return result;
}

export async function consultar115(client: Client115, uid: number, input: unknown) {
  input115(int32_115Schema, uid);
  const value = input115(consultar115InputSchema, input);
  const result = response115(consulta115Schema, await call115(client, 'consultar', {
    p_user_id: uid, p_chave: value.idempotencyKey,
  }));
  assertResponse115(result.ownerId === uid && (result.status !== 'confirmed' || result.result.ownerId === uid));
  // No contract/account input exists here: do not invent a match or interpret not_found as rollback.
  return result;
}
