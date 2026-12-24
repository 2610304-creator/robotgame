// ---------- data written as text ----------
// Bytes of a data string. The source files hold base64; build.py writes every long one into the page as "~<bytes>:" and 13 bits in two of
// 91 signs, 7.7 % shorter: room for more models in the 16 MiB a page may have.
function txU8(s){if(s[0]!=='~'){const t=atob(s),u=new Uint8Array(t.length);for(let i=0;i<t.length;i++)u[i]=t.charCodeAt(i);return u}
  let T=txU8.T;if(!T){T=txU8.T=new Uint8Array(128);let k=0;for(let c=33;c<127;c++)if(c!==34&&c!==60&&c!==92)T[c]=k++}
  let i=s.indexOf(':')+1,p=0,b=0,l=0;const n=+s.slice(1,i-1),o=new Uint8Array(n);
  while(p<n){b|=(T[s.charCodeAt(i)]+T[s.charCodeAt(i+1)]*91)<<l;i+=2;l+=13;while(l>7&&p<n){o[p++]=b&255;b>>>=8;l-=8}}return o}
