function createInkArt(){
const defs=()=>'<defs><linearGradient id="alleyShade" x1="0" x2="0" y1="0" y2="1"><stop stop-color="#121121" stop-opacity=".26"/><stop offset=".45" stop-color="#121121" stop-opacity="0"/><stop offset="1" stop-color="#090e1b" stop-opacity=".52"/></linearGradient></defs>';
function backdrop(type=0,bg=''){return '<image href="'+bg+'" x="0" y="0" width="1600" height="900" preserveAspectRatio="xMidYMid slice"/><rect width="1600" height="900" fill="url(#alleyShade)"/>';}
return {defs,backdrop};
}
const InkArt=createInkArt();
