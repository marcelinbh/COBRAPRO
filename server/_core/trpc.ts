import { NOT_ADMIN_ERR_MSG, UNAUTHED_ERR_MSG } from '@shared/const';
import { initTRPC, TRPCError } from "@trpc/server";
import superjson from "superjson";
import type { TrpcContext } from "./context";
import { isGenerationMessage131, needsGeneration131 } from '../../shared/dataGeneration131';
import { assertDataGeneration131 } from '../services/dataGeneration131';

const t = initTRPC.context<TrpcContext>().create({
  transformer: superjson,
  errorFormatter({ shape, path, ctx }) {
    if (!isGenerationMessage131(shape.message) && (path !== "auth.me" || !ctx?.authUnavailable)) return shape;
    // The default development shape can include a stack, even for a fixed message.
    const { stack: _stack, ...data } = shape.data;
    return { ...shape, data };
  },
});

export const router = t.router;
export const publicProcedure = t.procedure;

const requireUser = t.middleware(async opts => {
  const { ctx, next } = opts;

  if (!ctx.user) {
    throw new TRPCError({ code: "UNAUTHORIZED", message: UNAUTHED_ERR_MSG });
  }

  return next({
    ctx: {
      ...ctx,
      user: ctx.user,
    },
  });
});

const generationIngress131 = t.middleware(async opts => {
  if (needsGeneration131(opts.path, opts.type)) await assertDataGeneration131(opts.ctx.req.headers);
  return opts.next();
});
export const protectedProcedure = t.procedure.use(requireUser).use(generationIngress131);

export const adminProcedure = t.procedure.use(
  t.middleware(async opts => {
    const { ctx, next } = opts;

    if (!ctx.user || ctx.user.role !== 'admin') {
      throw new TRPCError({ code: "FORBIDDEN", message: NOT_ADMIN_ERR_MSG });
    }

    return next({
      ctx: {
        ...ctx,
        user: ctx.user,
      },
    });
  }),
).use(generationIngress131);
