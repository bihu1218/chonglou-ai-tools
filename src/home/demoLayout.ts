import {unknownFacts} from './fengShui';
import type {HomeContext,RoomObject} from './fengShui';
export function demoLayout():{objects:RoomObject[];context:HomeContext;label:string}{
 const item=(id:string,kind:RoomObject['kind'],name:string,x:number,y:number,w:number,d:number,rotation=0):RoomObject=>({id,kind,name,x,y,w,d,rotation,confirmed:true,source:'user',positionSource:'用户调整'});
 return {label:'示例布局，非你家照片',objects:[item('demo-bed','bed','示例床',65,38,30,40),item('demo-door','door','示例房门',65,86,22,5),item('demo-mirror','mirror','示例镜子',35,38,5,22,90),item('demo-cabinet','cabinet','示例柜体',13,20,19,27),item('demo-plant','plant','示例植物',18,73,13,13)],context:{room:'bedroom',north:'up',movable:true,layoutConfirmed:true,facts:{...unknownFacts,bedDoor:'yes',mirrorBed:'yes',bedSupport:'yes',pathClear:'yes'}}};
}
