// This is a pose for the complete original A image, not a new flame drawing.
// Linked rotations reorient its thick lower body and sweep the upper arc into
// distinct section poses. Irregular ignition kicks add idle articulation.
export const FIRE_PADDING=.30;

const finite=(n,fallback=0)=>Number.isFinite(n)?n:fallback;
const clamp=n=>Math.min(1,Math.max(0,n));
const smooth=(a,b,n)=>{const t=clamp((n-a)/(b-a));return t*t*(3-2*t);};
const hash=(cycle,seed)=>{const n=Math.sin(cycle*78.233+seed*37.719)*43758.5453;return n-Math.floor(n);};

function ignition(time,delay,seed,period=1.67){
  const position=(time-delay)/period,cycle=Math.floor(position),phase=position-cycle;
  // Quick birth and lift, a short extended tongue, then a longer torn recovery.
  // Cycle amplitudes vary; each downstream joint receives the event later.
  const life=smooth(0,.085,phase)*(1-smooth(.23,.91,phase));
  return{value:life*(.76+.24*hash(cycle,seed)),life};
}

function hingeAngles(progress){
  const poses=[[0,-.10,0],[.34,-.10,0],[.43,-.22,-.72],[.55,-.22,-.85],[.69,.08,-.20],[.90,-.25,-.60],[1,-.25,-.60]];
  let index=0;while(index<poses.length-2&&progress>poses[index+1][0])index++;
  const a=poses[index],b=poses[index+1],t=smooth(a[0],b[0],progress);
  return{lower:a[1]+(b[1]-a[1])*t,upper:a[2]+(b[2]-a[2])*t};
}

/**
 * fireShape(state, seconds) returns a pure source-UV mesh pose:
 *   warp({x,y}) -> deformed normalized source UV {x,y}
 *   tip -> deformed original upper-fork UV; padding -> FIRE_PADDING
 *   activity / distalLife -> 0..1 material controls; channels -> pose diagnostics
 *
 * state.energy is the explicit activation (0 preserves every source point).
 * state.p controls unfurl -> scoop bend -> mix lift -> closing fold. The caller
 * transforms warped UV through the usual uniform A artwork/world transform.
 * x<=.28 is exactly pinned, including the complete package connector. The upper
 * fork sweeps left/down at scoop and opens again at mix. Occupied source cells
 * retain positive mesh orientation and core thickness. Some completely empty
 * proximal UV cells can fold under this large rotation; they contain no A pixels.
 * Nothing samples, recolours, replaces or mutates the approved PNG.
 */
export function fireShape(state={},seconds=0){
  const time=Math.max(0,finite(seconds)),energy=clamp(finite(state?.energy));
  const p=clamp(finite(state?.p)),returnFold=smooth(.78,1,p);
  const unfurl=smooth(.255,.40,p)*(1-.65*returnFold);
  const scoopWrap=smooth(.35,.47,p)*(1-smooth(.50,.56,p));
  const mixSweep=smooth(.56,.69,p)*(1-smooth(.78,.90,p));
  const root=ignition(time,0,1),bend=ignition(time,.075,1),head=ignition(time,.15,1),fork=ignition(time,.245,1);
  const torn=ignition(time,.19,7,.93);
  const coreBeat=.84*root.value+.16*torn.value;
  const forkBeat=.77*fork.value+.23*torn.value;

  // Cumulative linked lifts keep each more distal row above its parent. This
  // makes the whole open arc articulate without collapsing it into a tube.
  const coreLift=.025+.075*coreBeat+.012*unfurl;
  const bendLift=.018+.045*bend.value+.012*scoopWrap;
  const headLift=.014+.032*head.value+.016*mixSweep;
  const forkLift=.008+.028*forkBeat;
  const baseCurl=.010+.014*coreBeat;
  const bendCurl=.020+.028*bend.value+.010*scoopWrap;
  const forkCurl=.020+.030*forkBeat+.008*mixSweep;

  function lift(point){
    const x=finite(point?.x),y=finite(point?.y);
    if(energy===0||x<=.28)return{x,y};
    const hinge=smooth(.28,.48,x);
    const lower=1-smooth(.48,.90,y),upper=1-smooth(.14,.67,y),outer=1-smooth(.02,.34,y);
    const lift=coreLift+bendLift*lower+headLift*upper+forkLift*outer;
    // Curl only contracts toward the open/left side. Positive, monotone row
    // weights keep grid triangles oriented and retain the original core mass.
    const curl=Math.min(.14,baseCurl+bendCurl*upper+forkCurl*outer);
    return{x:.28+(x-.28)*(1-energy*curl),y:y-energy*hinge*lift};
  }

  const angles=hingeAngles(p),lowerAngle=energy*(angles.lower-.12*coreBeat),upperAngle=energy*(angles.upper-.14*forkBeat);
  const lowerPivot={x:.40,y:.84};
  function rotate(point,pivot,angle){
    const c=Math.cos(angle),s=Math.sin(angle),dx=(point.x-pivot.x)*1.5,dy=point.y-pivot.y;
    return{x:pivot.x+(dx*c-dy*s)/1.5,y:pivot.y+dx*s+dy*c};
  }
  function lower(point){return rotate(point,lowerPivot,lowerAngle*smooth(.28,.58,point.x));}
  const upperPivot=lower({x:.84,y:.56});
  function warp(point){
    const x=finite(point?.x),y=finite(point?.y);
    if(energy===0||x<=.28)return{x,y};
    const influence=smooth(.28,.34,x)*(1-smooth(.30,.64,y));
    const hinged=rotate(lower({x,y}),upperPivot,upperAngle*influence),raised=lift({x,y});
    return{x:hinged.x+(raised.x-x)*.30,y:hinged.y+(raised.y-y)*.45};
  }

  const activity=energy*clamp((coreBeat+bend.value+head.value+forkBeat)/4);
  const life=clamp(.84*fork.life+.16*torn.life);
  return{
    warp,tip:warp({x:.68,y:.12}),padding:FIRE_PADDING,activity,
    distalLife:1-energy*(1-life),
    channels:{unfurl,scoopWrap,mixSweep,returnFold,lowerAngle,upperAngle,coreLift:energy*coreLift,bendLift:energy*bendLift,headLift:energy*headLift,forkLift:energy*forkLift},
  };
}
