// Coordinates traced in the 810 × 608 north-up reference map. One projection serves
// the terrain, scene landmarks, walking routes and minimap. Habitat stops are interpretive.
window.RiverGeography = (() => {
  const scale = 320 / 810;
  const point = (x, y) => [x * scale, y * scale];
  const line = points => points.map(([x,y]) => point(x,y));
  const shore = line([[140,-40],[140,0],[124,56],[123,79],[112,108],[101,149],[98,181],[96,213],[86,260],[78,303],[76,330],[72,364],[65,390],[60,419],[47,458],[31,506],[22,560],[7,608],[0,650]]);
  // Mid-channel samples from OSM water outline 164805277 align both banks to the buildings.
  const creek = line([[855,76],[809,76.3],[790,74.1],[747,79.0],[714,83.7],[688,93.0],[654,105.9],[634,117.3],[622,127.2],[613,135.4],[605,143.5],[595,156.8],[586,168.6],[577,175.6],[565,182.0],[551,188.7],[531,198.2],[515,205.3],[495,214.2],[481,217.4],[469,216.0],[455,213.7],[436,210.7],[424,207.2],[405,200.7],[386,192.3],[367,183.8],[344,176.0],[321,169.1],[300,163.2],[280,155.6],[266,148.3],[252,140.4],[222,126],[205,121],[184,105],[165,94],[146,87],[122,81],[115,80]]);
  function eastBank(z) {
    if (z <= shore[0][1]) return shore[0][0];
    for (let i=1;i<shore.length;i++) {
      const [bx,bz]=shore[i];
      if(z<=bz){const [ax,az]=shore[i-1];return ax+(bx-ax)*(z-az)/(bz-az);}
    }
    return shore[shore.length-1][0];
  }
  const width = x => 2.35 - 1.25 * Math.max(0,Math.min(1,(x-50)/265));
  const ways = [];
  function way(id,kind,width,points) { ways.push({id,kind,width,points:line(points)}); }
  way('metroRoad','avenue',5,[[430,-16],[443,62],[458,121],[469,174],[469,214],[466,280],[464,337],[460,405],[454,459],[445,530],[435,608],[432,635]]);
  way('rail','rail',2.8,[[293,-15],[283,64],[272,132],[264,195],[254,265],[243,334],[234,395],[223,457],[211,534],[198,625]]);
  way('parkRoad','highway',4.4,[[251,-15],[239,62],[226,130],[215,193],[204,255],[194,321],[182,397],[176,454],[169,530],[162,625]]);
  way('overpass','viaduct',5.4,[[-22,405],[68,399],[139,404],[218,416],[289,425],[362,436],[454,450],[524,460],[590,466],[643,463],[698,451],[755,429],[828,406]]);
  way('rampNW','ramp',1.9,[[69,399],[97,390],[122,365],[150,335],[172,325],[189,321],[201,277]]);
  way('rampSW','ramp',1.9,[[66,400],[96,411],[118,433],[145,461],[166,475],[173,495]]);
  way('rampNE','ramp',1.9,[[185,345],[176,367],[169,388],[167,404],[192,413],[217,416]]);
  way('rampSE','ramp',1.9,[[190,413],[179,423],[173,444],[172,465]]);
  way('northBlocks','street',2.1,[[298,17],[346,20],[366,103],[379,166]]);
  way('westCampus','street',2.2,[[298,182],[335,191],[379,203],[414,215],[468,244]]);
  way('campusWest','street',2.0,[[379,202],[370,253],[363,300],[355,346],[347,393],[336,469],[328,532],[320,610]]);
  way('southBlocks','street',2.4,[[261,379],[307,385],[348,392],[400,399],[460,406],[485,381],[546,323],[589,292],[617,242]]);
  way('schoolLane','street',1.8,[[468,244],[501,220],[527,208],[560,185],[593,156],[618,129],[647,109],[684,95],[732,85],[812,80]]);
  way('hwasinLane','street',1.9,[[466,300],[509,300],[534,295],[561,290],[584,302],[612,334],[652,352],[696,365]]);
  way('northLane','street',2,[[286,87],[331,97],[367,106],[408,120],[456,132],[495,111],[534,88]]);
  way('southLane','street',2,[[240,469],[299,481],[354,490],[450,505],[498,515],[554,543]]);
  way('southMarket','street',1.7,[[280,417],[269,467],[258,519],[249,567],[241,610]]);
  way('southernBlocks','street',1.8,[[422,449],[409,490],[402,536],[393,607]]);
  way('stationEast','street',1.8,[[493,438],[531,408],[566,374],[597,343],[630,304]]);
  way('lowerTown','street',1.8,[[219,576],[263,581],[322,589],[385,596],[435,599]]);
  way('eastCampus','street',1.7,[[613,133],[630,152],[609,176],[587,200],[565,222],[538,250],[531,280],[539,295]]);
  way('northSchool','street',1.5,[[548,85],[566,64],[592,49],[617,33],[650,24]]);
  const transit=[
    {name:'화명역 (철도)',kind:'rail',loc:point(230,456)},
    {name:'화명역 (도시철도)',kind:'metro',loc:point(473,401)}
  ];
  const source=window.HwamyeongBuildings;
  const buildings=source.buildings.map(b=>({...b,ring:line(b.ring)}));
  const schools=[
    {name:'화명초등학교',kind:'elementary',main:758996934,viewer:point(586,78)},
    {name:'화명고등학교',kind:'high',main:398079991,viewer:point(345,206)},
    {name:'화신중학교',kind:'middle',main:398078718,viewer:point(502,254)}
  ].map(s=>{
    const ring=buildings.find(b=>b.id===s.main).ring;
    const bounds=axis=>ring.map(p=>p[axis]);
    const middle=axis=>(Math.min(...bounds(axis))+Math.max(...bounds(axis)))/2;
    return {...s,loc:[middle(0),middle(1)],campus:line(source.campuses[s.kind])};
  });
  const fields=source.fields.map(line);
  const bridge=point(469,214);
  // Use the water-facing side of the elementary school for the starting trail.
  const stops={
    school: [596,137],schoolPath:[592,146],schoolBank:[578,163],northBend:[540,185],northBankPath:[509,198],northApproach:[488,196],gateTurn:[473,194.5],crossing:[469,188],
    bridge:[469,244],nearBend:[502,227],upstream:[541,207],midstream:[577,186],bend:[614,155],upper:[649,123],valley:[717,98],
    meadow:[427,226],railApproach:[375,206],railPass:[285,172],parkPass:[222,146],mouth:[140,103],
    riverside:[124,131],fork:[104,215],pierTurn:[95,245],nakdong:[60,245],
    southFork:[102,274],wetland:[116,299],reeds:[132,190]
  };
  const trailPoints=Object.fromEntries(Object.entries(stops).map(([id,p])=>[id,point(...p)]));
  const trailLines=[
    ['school','schoolPath','schoolBank','northBend','northBankPath','northApproach','gateTurn','crossing','bridge','nearBend','upstream','midstream','bend','upper','valley'],
    ['bridge','meadow','railApproach','railPass','parkPass','mouth','riverside','fork','pierTurn','nakdong'],
    ['fork','reeds'],['pierTurn','southFork','wetland']
  ];
  return {width:320,depth:608*scale,point,transit,shore,eastBank,creek,creekWidth:width,ways,schools,buildings,fields,bridge,trailPoints,trailLines,
    pier:{x0:point(49,0)[0],x1:point(106,0)[0],z:point(0,245)[1],hw:2.25},
    pond:{x:point(127,0)[0],z:point(0,323)[1],rx:6.1,rz:7.2},
    reeds:{x0:point(118,0)[0],x1:point(169,0)[0],z0:point(0,161)[1],z1:point(0,217)[1]}};
})();
