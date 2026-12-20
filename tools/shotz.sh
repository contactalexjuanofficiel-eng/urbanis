#!/bin/bash
# usage: tools/shotz.sh out.png W H ville zoom [indexNoeudCentre] [scenario-extra-JS]  : capture centrée sur un quartier, avec zoom view.z
D="$(cd "$(dirname "$0")" && pwd)"
JS="(function(){var h=TM_SCENARIO('$4');var v=h.view,n=h.nodes[${6:-0}];var cw=document.getElementById('cv').clientWidth,ch=document.getElementById('cv').clientHeight;v.z=$5;var sc=Math.min(cw/(cw<ch?640:1000),ch/(cw<ch?1000:640)),ox=(cw-(cw<ch?640:1000)*sc)/2,oy=(ch-(cw<ch?1000:640)*sc)/2;v.px=cw/2-ox-n.x*sc*v.z;v.py=ch/2-oy-n.y*sc*v.z;${7};return h})()"
"$D/shot.sh" "$1" "$2" "$3" "$JS" "${8:-6000}"
