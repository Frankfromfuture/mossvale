// Dimensions in town metres. Rise is the space above the playing surface
// for a serve, a jump or a lifted arm. It affects framing, not collisions.
export const lane={w:5.94,d:11.75,z:.115,rise:2.4,railX:2.92,railY:5.69}
export const bridge={w:7.8,d:5.6,z:2.79,rise:4.6,water:-1.15,takeoff:-3.32,target:-5}
export const clay={w:15.56,d:9.51,z:.11,rise:3.2,base:6.16,side:2.68,singles:2.21}
export const pipe={w:11.56,d:5.67,z:.2,rise:7.4,flat:2,lip:5.1,deck:2.53}
export const sandCourt={w:8.18,d:5.66,z:.035,rise:5.6,player:3.51}
export const pitch={w:12.82,d:5.51,z:.096,rise:4.3}
export const rink={w:12.21,d:8.43,z:.135,rise:3.2,snowmen:[-3.95,0,3.95],row:-2.35}
export const venues={balote:lane,'stari-most':bridge,'tie-break':clay,'mini-ramp':pipe,
  frescobol:sandCourt,cricket:pitch,'snowball-fight':rink}

// A circular transition tangent to the flat, terminating flush at the lip.
const rise=pipe.deck-pipe.z
export const radius=((pipe.lip-pipe.flat)**2+rise**2)/(2*rise)
export function rampRise(x){
  const u=Math.max(0,Math.min(pipe.lip,Math.abs(x))-pipe.flat)
  return radius-Math.sqrt(radius*radius-u*u)
}
