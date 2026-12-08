/* ---- Daten: später in eine JSON-Datei auslagern ---- */
export const MAPS={r1:"/maps/realm1.webp",r3:"/maps/realm3.webp"};
export const REALMS = [
  {id:"r1", num:"I", name:"Earth", sub:"The Ligurian Sea", map:true,
   regions:[
    {n:"Corse", x:2480, y:2800, rx:290, ry:600, t:"Die Insel im Süden der Karte. Platzhaltertext."},
    {n:"Elba", x:3395, y:2170, rx:150, ry:75, t:"Platzhaltertext zu Elba."},
    {n:"France", x:900, y:700, rx:700, ry:430, t:"Die französische Küste im Nordwesten. Platzhaltertext."},
    {n:"Italy", x:3500, y:900, rx:480, ry:600, t:"Die italienische Küste im Nordosten. Platzhaltertext."}]},
  {id:"r2", num:"II", name:"The Exile", sub:"-",
   regions:[]},
  {id:"r3", num:"III", name:"The Former Ligurian Empire", sub:"-", map:true,
   regions:[
    {n:"Gondoa", id:"gondoa", t:"", lore:""},
    {n:"Graal", id:"graal", t:"", lore:""},
    {n:"Greater Adria", id:"greater_adria", t:"", lore:""},
    {n:"Liguria", id:"liguria", t:"", lore:""},
    {n:"Novaligure", id:"novaligure", t:"", lore:""},
    {n:"Occitania Magna", id:"occitania_magna", t:"", lore:""},
    {n:"Vacantii", id:"vacantii", t:"", lore:""},
    {n:"X", id:"x", t:"", lore:""}]}
];
