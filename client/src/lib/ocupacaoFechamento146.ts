import { centavos146 } from '../../../shared/fechamento146';

/** Ocupação efêmera da tela146. Journal/UUID/payload não pertencem a este estado. */
export type TicketOcupacao146={readonly epoch:number;readonly alive:boolean};
export type Operacao146={readonly ticket:TicketOcupacao146;readonly tipo:'load'|'executar'|'conferir'};
export type Ocupacao146={readonly ticket:TicketOcupacao146;readonly operacao:Operacao146|null};

/** Trocar/revalidar ticket invalida o busy, inclusive voltando à mesma identidade. */
export function sincronizarOcupacao146(estado:Ocupacao146|null,ticket:TicketOcupacao146):Ocupacao146 {
 return estado?.ticket===ticket?estado:{ticket,operacao:null};
}
export function ocupada146(operacao:Operacao146|null,ticket:TicketOcupacao146):boolean {
 return operacao!==null&&operacao.ticket===ticket&&ticket.alive;
}
export function iniciarOcupacao146(estado:Ocupacao146,ticket:TicketOcupacao146,tipo:Operacao146['tipo']):Ocupacao146 {
 if(estado.ticket!==ticket||!ticket.alive||estado.operacao)return estado;
 return {...estado,operacao:{ticket,tipo}};
}
/** Identidade da operação, não só epoch: um finally antigo nunca libera sucessora. */
export function encerrarOcupacao146(estado:Ocupacao146,operacao:Operacao146):Ocupacao146 {
 return estado.operacao===operacao?{...estado,operacao:null}:estado;
}
/** BigInt também na apresentação de diferenças/derivados maiores que 25 dígitos. */
export function moedaFechamento146(s:string):string {
 const n=centavos146(s),a=n<0n?-n:n;
 return `${n<0n?'-':''}R$ ${(a/100n).toLocaleString('pt-BR')},${String(a%100n).padStart(2,'0')}`;
}
