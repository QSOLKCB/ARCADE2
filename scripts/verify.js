import {readFileSync} from "node:fs";import {createHash} from "node:crypto";
const p=JSON.parse(readFileSync(new URL("../vendor/PROVENANCE.json",import.meta.url)));
for(const f of p.files){const b=readFileSync(new URL("../"+f.destination,import.meta.url));const git=createHash("sha1").update("blob "+b.length+"\0").update(b).digest("hex");if(git!==f.gitBlob)throw Error("donor blob mismatch: "+f.destination);console.log(createHash("sha256").update(b).digest("hex"),f.destination);}
console.log("DONOR_BYTES_VERIFIED",p.files.length);
