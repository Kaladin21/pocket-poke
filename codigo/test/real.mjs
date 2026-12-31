import fs from 'fs';const D='/tmp/api-data/data/api/v2/';const names={};
for(const k of ['move','type'])for(const i of fs.readdirSync(D+k))if(/^\d+$/.test(i)){const j=JSON.parse(fs.readFileSync(D+k+'/'+i+'/index.json'));names[k+'/'+j.name]=i}
export function route(p){let[k,v]=p.split('/');if(names[k+'/'+v])v=names[k+'/'+v];try{return JSON.parse(fs.readFileSync(D+k+'/'+v+'/index.json'))}catch{return null}}
