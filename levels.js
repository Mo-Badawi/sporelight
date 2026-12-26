// Units are 16px tiles. solids/updrafts: [x,y,w,h]  plats/thorns: [x,y,w]
// air: carved out of solids  fake: walls that look solid but aren't [x,y,w,h]
// chest: secret treasure  warp: hidden shortcut two caves ahead  pods: flight pods
// vault:true means the chest needs a flight pod to reach
// movers: [x,y,w,dx,dy]  foes: [kind,x,y,range]  others: [x,y]
const LEVELS = [
{name:'First Light',hint:'Collect every firefly to wake the moon gate. Hold jump while falling to glide!',w:53,h:12,hue:200,start:[2,9],exit:[43,9],
 air:[[47,8,5,2]],fake:[[46,8,1,2]],chest:[48,9],warp:[50,9],
 solids:[[46,0,7,12],[0,10,14,2],[17,10,12,2],[34,10,12,2],[8,8,3,2],[38,8,2,2]],plats:[[20,7,4]],
 flies:[[9,6],[21,5],[31,7]],gems:[[5,9],[15,7],[25,9],[39,6]],lamps:[[18,9]]},
{name:'Beetle Road',hint:'Got a flight pod? Press jump again in mid-air and hold it to fly.',w:56,h:12,hue:260,start:[2,9],exit:[53,9],
 vault:true,air:[[23,1,4,2]],fake:[[27,1,1,2]],chest:[24,2],pods:[[31,6]],
 solids:[[22,0,6,4],[0,10,20,2],[23,10,14,2],[41,10,15,2],[13,8,2,2],[29,7,3,3],[46,8,2,2]],plats:[[16,6,4],[33,5,4]],thorns:[[25,9,2]],
 flies:[[17,4],[30,5],[35,3],[48,5]],gems:[[10,8],[21,7],[39,6],[43,9]],lamps:[[24,9],[42,9]],
 foes:[['beetle',8,9,3],['beetle',34,9,2],['beetle',50,9,2]]},
{name:'Bouncy Hollow',hint:'Puffcaps launch you sky high.',w:63,h:14,hue:320,start:[2,11],exit:[53,5],
 air:[[57,4,5,2]],fake:[[56,4,1,2]],chest:[58,5],warp:[60,5],
 solids:[[56,0,7,14],[0,12,16,2],[20,12,12,2],[37,12,19,2],[11,7,4,1],[27,8,3,4],[50,6,6,6]],plats:[[21,6,4],[40,7,4]],thorns:[[30,11,2],[43,11,3]],
 springs:[[8,11],[25,11],[47,11]],flies:[[12,5],[22,4],[34,8],[41,5]],gems:[[5,11],[18,9],[28,6],[47,4]],lamps:[[21,11],[38,11]],
 foes:[['beetle',5,11,2],['moth',34,6,2],['beetle',41,11,1]]},
{name:'The Breathing Cave',hint:'Hold jump inside an updraft to ride it.',w:60,h:16,hue:170,start:[2,13],exit:[57,4],
 vault:true,air:[[39,1,4,2]],fake:[[43,1,1,2]],chest:[40,2],pods:[[45,8]],
 solids:[[38,0,6,4],[0,14,12,2],[17,14,10,2],[35,14,12,2],[10,8,1,6],[22,7,5,7],[43,9,3,5],[53,5,7,11]],plats:[[13,6,4],[36,8,4]],thorns:[[17,13,2],[40,13,3]],
 updrafts:[[7,5,3,9],[19,4,3,10],[28,5,4,11],[48,3,4,13]],flies:[[14,4],[20,5],[30,6],[37,6],[50,4]],gems:[[4,13],[24,5],[29,10],[44,7]],lamps:[[23,6],[36,13]],
 foes:[['moth',33,8,2],['beetle',38,13,1]]},
{name:'Drifting Stones',hint:'The stones never stop. Time your leap.',w:69,h:13,hue:230,start:[2,10],exit:[59,10],
 air:[[63,9,5,2]],fake:[[62,9,1,2]],chest:[64,10],warp:[66,10],pods:[[41,6]],
 solids:[[62,0,7,13],[0,11,9,2],[21,11,6,2],[38,7,5,6],[55,11,7,2]],plats:[[22,6,3]],thorns:[],
 movers:[[11,10,3,5,0],[29,9,3,0,-4],[33,8,3,0,3],[45,8,3,6,0]],flies:[[14,7],[23,4],[31,3],[40,5],[50,5]],gems:[[6,10],[18,8],[25,10],[53,8]],lamps:[[22,10],[39,6]],
 foes:[['beetle',25,10,1],['moth',19,6,2],['moth',52,6,2]]},
{name:'Spitvine Garden',hint:'Spitvines pause between shots.',w:64,h:13,hue:100,start:[2,10],exit:[61,10],
 vault:true,air:[[43,1,4,2]],fake:[[42,1,1,2]],chest:[45,2],pods:[[36,7]],
 solids:[[42,0,6,4],[0,11,22,2],[26,11,16,2],[47,11,17,2],[10,9,2,2],[17,8,2,3],[34,8,3,3],[52,9,2,2],[57,8,1,3]],plats:[[12,6,3],[29,6,3],[38,5,3]],thorns:[[19,10,2],[37,10,2]],
 springs:[[50,10]],flies:[[13,4],[24,7],[30,4],[39,3],[50,4],[57,6]],gems:[[7,10],[18,6],[35,6],[44,8]],lamps:[[26,10],[48,10]],
 foes:[['vine',16,10,-1],['vine',33,10,-1],['beetle',40,10,1],['vine',56,10,-1],['moth',44,6,2]]},
{name:'Rootwell Climb',hint:'Up, up, up! Press down to drop through thin ledges.',w:33,h:32,hue:20,start:[3,29],exit:[21,3],
 air:[[26,28,5,2]],fake:[[25,28,1,2]],chest:[29,29],
 solids:[[26,0,7,32],[0,30,26,2],[0,0,1,30],[25,0,1,30],[7,27,3,3],[1,18,5,1],[17,12,8,1],[17,4,8,1]],plats:[[12,25,4],[18,23,5],[12,20,4],[8,16,4],[13,14,3],[8,9,4],[1,7,4]],thorns:[[12,29,5]],
 springs:[[22,22]],movers:[[7,22,3,0,-4]],updrafts:[[12,3,4,7]],
 flies:[[13,23],[23,16],[3,16],[21,10],[2,5],[14,4]],gems:[[22,29],[19,21],[9,14],[9,7]],lamps:[[13,19],[19,11]],
 foes:[['beetle',20,29,2],['moth',9,19,2],['beetle',21,11,2],['moth',7,6,2]]},
{name:'Heart of the Dark',hint:'One last gate. Bring every light home.',w:84,h:15,hue:290,start:[2,12],exit:[81,12],
 vault:true,air:[[41,1,4,2]],fake:[[40,1,1,2]],chest:[43,2],pods:[[37,8]],
 solids:[[40,0,6,4],[0,13,14,2],[19,13,8,2],[32,9,6,6],[50,13,10,2],[64,13,20,2],[24,10,3,3],[55,10,2,3],[69,10,2,3],[74,8,2,5]],plats:[[9,7,4],[66,6,4],[77,10,2]],thorns:[[21,12,2],[51,12,2],[71,12,3]],
 springs:[[7,12],[58,12]],movers:[[39,10,3,7,0]],updrafts:[[28,3,3,12],[60,4,3,11]],
 flies:[[10,5],[17,9],[29,4],[35,7],[44,6],[56,7],[61,5],[67,4],[75,6]],gems:[[4,12],[25,8],[48,7],[72,8],[78,12]],lamps:[[20,12],[33,8],[53,12],[65,12]],
 foes:[['beetle',11,12,2],['moth',22,8,2],['beetle',35,8,1],['moth',48,6,2],['vine',68,12,-1],['beetle',78,12,1]]}
];
// The practice cave: one move per section, no lives lost, no score.
const TUTORIAL={name:'Practice cave',hint:'',w:79,h:12,hue:0,start:[6,9],exit:[73,9],
 solids:[[0,10,18,2],[12,7,3,3],[24,10,23,2],[35,7,1,3],[39,0,1,8],[59,10,20,2]],plats:[[36,7,3]],
 flies:[[64,7]],gems:[[68,9]],lamps:[[16,9],[25,9],[41,9],[60,9]],pods:[[44,9]],foes:[['beetle',31,9,2]]};
if (typeof module!=='undefined') {module.exports=LEVELS;LEVELS.TUTORIAL=TUTORIAL;}
