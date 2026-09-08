import {unknownFacts} from './fengShui';
import type {RoomObject,HomeContext} from './fengShui';
export function approvedDemo():{objects:RoomObject[];context:HomeContext}{
 const item=(id:string,kind:RoomObject['kind'],name:string,x:number,y:number,w:number,d:number,rotation=0):RoomObject=>({id,kind,name,x,y,w,d,rotation,confirmed:true,source:'user',positionSource:'用户调整'});
 return {objects:[item('example-bed','bed','示例床',59,43,35,43),item('example-door','door','示例房门',3,70,20,5,90),item('example-window','window','示例窗',97,35,39,5,90),item('example-cabinet','cabinet','示例斗柜',12,28,15,22),item('example-plant','plant','示例绿植',83,79,12,12)],context:{room:'bedroom',north:'unknown',movable:true,layoutConfirmed:true,facts:{...unknownFacts,bedDoor:'yes',bedSupport:'yes',pathClear:'yes'}}};
}
