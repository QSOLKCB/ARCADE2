// Presentation helpers. Project strings only enter text and native field values.
export const $ = id => document.getElementById(id);
export const text = (id,value) => $(id).textContent=value;
export function element(tag,content="",className="") {
  const el=document.createElement(tag);
  el.textContent=content;
  el.className=className;
  return el;
}
export function action(label,callback,className="") {
  const el=element("button",label,className);
  el.onclick=callback;
  return el;
}
export function shortcuts(panel,items) {
  panel.replaceChildren();
  for (const [key,description] of items) {
    const row=element("div","","row");
    row.append(element("kbd",key),description);
    panel.append(row);
  }
}
export function field(label,value,change,options={}) {
  const el=element("label",label);
  const input=document.createElement("input");
  input.type=typeof value==="number"?"number":"text";
  Object.assign(input,{value},options);
  input.onchange=()=>change(input.type==="number"?input.valueAsNumber:input.value);
  input.onkeydown=e=>{
    if (e.key==="Enter") input.blur();
    if (e.key==="Escape") { input.value=value; input.blur(); }
  };
  el.append(input);
  return el;
}
export async function readFile(file,maximum) {
  if (file.size>maximum) throw Error("File exceeds the "+maximum+" byte limit");
  return new TextDecoder("utf-8",{fatal:true}).decode(await file.arrayBuffer());
}
export function download(name,json) {
  const a=document.createElement("a");
  a.href=URL.createObjectURL(new Blob([json],{type:"application/json"}));
  a.download=name+".json";
  a.click();
  setTimeout(()=>URL.revokeObjectURL(a.href),30000);
}
const paths={
  plus:"M12 5v14M5 12h14",minus:"M5 12h14",close:"M5 5l14 14M19 5L5 19",
  folder:"M2 18V5h8l2 3h9v4M2 19l4-8h16l-4 8z",
  copy:"M9 9h12v12H9zM5 15H3V3h12v2",
  save:"M4 3h13l4 4v14H4zM8 3v6h8V3M8 21v-7h9v7",
  in:"M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5",
  out:"M12 15V3M7 8l5-5 5 5M4 15v5h16v-5",
  help:"M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0M9 9a3 3 0 1 1 5 2l-2 2v1m0 3v.1",
  play:"M6 3l14 9-14 9z",pause:"M7 4v16M17 4v16",
  back:"M21 12H3m8-8-8 8 8 8",
  delete:"M3 6h18M9 3h6M6 6l1 15h10l1-15m-8 4v7m4-7v7",
  tiles:"M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z",
  stack:"M2 8l10-5 10 5-10 5zM2 12l10 5 10-5M2 16l10 5 10-5",
  undo:"M4 4v6h6M4 10c7-10 20-4 16 6-2 6-11 6-14 2",
  redo:"M20 4v6h-6m6 0C13 0 0 6 4 16c2 6 11 6 14 2",
  pointer:"M4 3l16 9-7 1 5 7-3 2-5-8-4 6z",
  pan:"M7 14V7a1.5 1.5 0 1 1 3 0v4-7a1.5 1.5 0 1 1 3 0v7-6a1.5 1.5 0 1 1 3 0v6-3a1.5 1.5 0 1 1 3 0v7a7 7 0 0 1-12 5l-4-6a1.5 1.5 0 0 1 2-2z",
  grid:"M8 3v18m8-18v18M3 8h18M3 16h18",
  paste:"M8 5H4v16h16V5h-4M8 3h8v5H8zM8 13h8m-8 4h5",
  fit:"M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6",
  pulse:"M2 12h5l3-8 4 16 3-8h5"
};
export function icon(button,key,label) {
  const svg=document.createElementNS("http://www.w3.org/2000/svg","svg");
  const path=document.createElementNS(svg.namespaceURI,"path");
  for (const [k,v] of Object.entries({viewBox:"0 0 24 24",stroke:"currentColor","stroke-width":key==="pause"?4:1.8,
    "stroke-linejoin":"round","stroke-linecap":"round",fill:key==="play"?"currentColor":"none","aria-hidden":"true"})) svg.setAttribute(k,v);
  path.setAttribute("d",paths[key]);
  svg.append(path);
  button.replaceChildren(svg);
  if (label) button.append(element("span",label));
  button.setAttribute("aria-label",label||button.title);
  button.title ||= label;
}
for (const button of document.querySelectorAll("[data-icon]")) icon(button,button.dataset.icon,button.textContent);
for (const button of document.querySelectorAll("[data-close]")) button.onclick=()=>button.closest("dialog").close();
