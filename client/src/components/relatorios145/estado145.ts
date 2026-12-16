import type { Resposta145, Visao145 } from '../../../../shared/relatorios145';
export type ResultadoPrivado145={epoch:number;key:string;result:Resposta145};
export function resultadoVisivel145(r:ResultadoPrivado145|null,atual:{epoch:number;key:string;ownerId:number;generation:number;visao:Visao145|null;ready:boolean;vigente:boolean;carregando:boolean;erro:string|null}):Resposta145|null{
  return r&&r.epoch===atual.epoch&&r.key===atual.key&&r.result.ownerId===atual.ownerId&&r.result.generation===atual.generation&&r.result.visao===atual.visao&&atual.ready&&atual.vigente&&!atual.carregando&&!atual.erro?r.result:null;
}
