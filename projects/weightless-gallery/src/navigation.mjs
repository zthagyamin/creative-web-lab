import {Vector3} from 'three';
export function followPose(player,yaw,pitch){const distance=10.5,c=Math.cos(pitch);return new Vector3(player.x+Math.sin(yaw)*distance*c,2.4+Math.sin(pitch)*distance,player.z+Math.cos(yaw)*distance*c);}
export function exploreTarget(player,yaw){return new Vector3(player.x-Math.sin(yaw)*5,3.3,player.z-Math.cos(yaw)*5);}
