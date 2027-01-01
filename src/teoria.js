
export const L=['Do','Re','Mi','Fa','Sol','La','Si'],P=[0,2,4,5,7,9,11];
export const S=[
 {n:'Mayor',lv:'Nivel 1',d:'Alegre. La base de todo.',st:[0,1,2,3,4,5,6],se:[0,2,4,5,7,9,11]},
 {n:'Menor natural',lv:'Nivel 2',d:'Suena más triste o seria.',st:[0,1,2,3,4,5,6],se:[0,2,3,5,7,8,10],m:1},
 {n:'Pentatónica mayor',lv:'Nivel 3',d:'Solo 5 notas. Ideal para cantar.',st:[0,1,2,4,5],se:[0,2,4,7,9]},
 {n:'Pentatónica menor',lv:'Nivel 4',d:'5 notas, muy usada en rock.',st:[0,2,3,4,6],se:[0,3,5,7,10],m:1},
 {n:'Blues',lv:'Nivel 5',d:'Pentatónica menor con una nota extra.',st:[0,2,3,3,4,6],se:[0,3,5,6,7,10],m:1},
 {n:'Menor armónica',lv:'Nivel 6',d:'Menor con sabor oriental.',st:[0,1,2,3,4,5,6],se:[0,2,3,5,7,8,11],m:1},
 {n:'Menor melódica',lv:'Nivel 7',d:'La más avanzada (subiendo).',st:[0,1,2,3,4,5,6],se:[0,2,3,5,7,9,11],m:1}];
// [letra, semitono] de cada tónica
export const MAJ=[[0,0],[1,1],[1,2],[2,3],[2,4],[3,5],[3,6],[4,7],[5,8],[5,9],[6,10],[6,11]];
export const MIN=[[0,0],[0,1],[1,2],[2,3],[2,4],[3,5],[3,6],[4,7],[4,8],[5,9],[6,10],[6,11]];
const acc=(l,pc)=>{let a=((pc-P[l])%12+12)%12;return a>6?a-12:a};
export const name=(l,pc)=>{const a=acc(l,pc);return L[l]+(a>0?'♯'.repeat(a):'♭'.repeat(-a))};
export const notes=(s,[l,pc])=>s.st.map((st,i)=>{const x=(l+st)%7,p=pc+s.se[i];return{n:name(x,p%12),p,a:Math.abs(acc(x,p%12))}});
export const roots=s=>(s.m?MIN:MAJ).map(r=>({r,c:notes(s,r).reduce((t,x)=>t+x.a,0)})).sort((a,b)=>a.c-b.c);
