import {describe,it,expect} from 'vitest';
import {initialTickets,sample,validateChange,validateRaffle,csv} from '../src/domain';
describe('Rifa',()=>{
 it('genera 150 números con extremos correctos',()=>{const t=initialTickets(sample);expect(t).toHaveLength(150);expect(t[0].number).toBe(0);expect(t.at(-1)?.number).toBe(149);});
 it('rechaza rangos y precios inválidos',()=>{for(const edit of [{end:1000},{start:-1},{end:300},{end:-1},{price:0},{price:1.5}])expect(()=>validateRaffle({...sample,...edit})).toThrow();});
 it('impide confirmaciones parciales por número ocupado',()=>{const t=initialTickets(sample);t[1].status='confirmed';expect(()=>validateChange(t,[0,1],false,'Ana','')).toThrow();expect(t[0].status).toBe('available');});
 it('rechaza duplicados, lotes grandes y liberaciones sin motivo',()=>{const t=initialTickets(sample);expect(()=>validateChange(t,[0,0],false,'Ana','')).toThrow();expect(()=>validateChange(t,[0,1,2,3],false,'Ana','')).toThrow();t[0].status='confirmed';expect(()=>validateChange(t,[0],true,'','')).toThrow();expect(()=>validateChange(t,[0],true,'','Error de carga')).not.toThrow();});
 it('exporta CSV escapando fórmulas, comillas y saltos',()=>{const result=csv([{number:1,name:'=SUM(1)',contact:'a"b',reference:'x\ny',note:'',actor:'uid',status:'confirmed',revision:1,eventId:'e'}]);expect(result).toContain("\"'=SUM(1)\"");expect(result).toContain('"a""b"');expect(result).toContain('"x\ny"');});
});
