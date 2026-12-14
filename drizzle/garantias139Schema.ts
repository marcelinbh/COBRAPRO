import { sql } from 'drizzle-orm';
import { check, integer, jsonb, pgSchema, primaryKey, text, timestamp, unique, uuid } from 'drizzle-orm/pg-core';
import type { Garantia139 } from '../shared/garantias139';

/** Modelo PostgreSQL privado da migração0077. Sem FK/colunas em tabelas públicas.
 * ACL, funções SECURITY DEFINER, manifesto e triggers são definidos pelo SQL0077.
 * Não registrar no gerador MySQL legado nem usar como fallback de gravação.
 */
export const schemaGarantias139 = pgSchema('garantias139');
export const estadoGarantias139 = schemaGarantias139.table('estado', {
  ownerId: integer('owner_id').notNull(),
  contratoId: integer('contrato_id').notNull(),
  versao: integer('versao').notNull(),
  itens: jsonb('itens').$type<Garantia139[]>().notNull(),
}, table => [
  primaryKey({ columns: [table.ownerId, table.contratoId] }),
  unique('estado_contrato_id_key').on(table.contratoId),
  check('estado_owner_id_check', sql`${table.ownerId} > 0`),
  check('estado_contrato_id_check', sql`${table.contratoId} > 0`),
  check('estado_versao_check', sql`${table.versao} >= 0`),
  check('estado_itens_check', sql`jsonb_typeof(${table.itens}) = 'array'`),
]).enableRLS();

export const journalGarantias139 = schemaGarantias139.table('journal', {
  ownerId: integer('owner_id').notNull(),
  chave: uuid('chave').notNull(),
  tipo: text('tipo').$type<'criar' | 'editar' | 'recuperar'>().notNull(),
  contratoId: integer('contrato_id'),
  request: jsonb('request').$type<Record<string, unknown>>().notNull(),
  requestHash: text('request_hash').notNull(),
  itensIniciais: jsonb('itens_iniciais').$type<Garantia139[]>(),
  itensHash: text('itens_hash'),
  resultado: jsonb('resultado').$type<Record<string, unknown>>().notNull(),
}, table => [
  primaryKey({ columns: [table.ownerId, table.chave] }),
  check('journal_owner_id_check', sql`${table.ownerId} > 0`),
  check('journal_tipo_check', sql`${table.tipo} IN ('criar', 'editar', 'recuperar')`),
  check('journal_request_hash_check', sql`${table.requestHash} ~ '^[a-f0-9]{64}$'`),
  check('journal_contrato_id_check', sql`${table.contratoId} IS NULL OR ${table.contratoId} > 0`),
  check('journal_check', sql`(${table.tipo} = 'criar') = (${table.itensIniciais} IS NOT NULL)`),
  check('journal_check1', sql`(${table.tipo} = 'criar') = (${table.itensHash} IS NOT NULL)`),
  check('journal_check2', sql`${table.tipo} = 'recuperar' OR ${table.contratoId} IS NOT NULL`),
]).enableRLS();

export const instalacaoGarantias139 = schemaGarantias139.table('instalacao', {
  id: integer('id').primaryKey(),
  antes37: text('antes37').notNull(),
  depois37: text('depois37').notNull(),
  funcoesNovas: jsonb('funcoes_novas').$type<number[]>().notNull(),
  financeiroHash: text('financeiro_hash').notNull(),
  metadataHash: text('metadata_hash').notNull(),
  registradoEm: timestamp('registrado_em', { withTimezone: true }).notNull().default(sql`clock_timestamp()`),
}, table => [check('instalacao_id_check', sql`${table.id} = 1`)]).enableRLS();

export type EstadoGarantiasRow139 = typeof estadoGarantias139.$inferSelect;
export type JournalGarantiasRow139 = typeof journalGarantias139.$inferSelect;
export type InstalacaoGarantiasRow139 = typeof instalacaoGarantias139.$inferSelect;
