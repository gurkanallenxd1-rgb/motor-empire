export const HOUR_MS = 2500;
export const DAY_MS = HOUR_MS * 24;
export const OFFLINE_LIMIT = 60 * DAY_MS;

export const startClock = wall => ({wall, offset:0, paused:false});

export function elapsedWall(clock, now) {
  return clock.paused ? 0 : Math.min(OFFLINE_LIMIT,Math.max(0,now-clock.wall)+pace.extra(clock.wall,now));
}

export function projectedOffset(clock, now) {
  return Math.min(DAY_MS,clock.offset+elapsedWall(clock,now));
}

export function gameTime(day, offset = 0) {
  return (day-1)*DAY_MS+offset;
}

export function deliveryTime(bike) {
  return bike.shipping.arrivalMs ?? gameTime(bike.shipping.arrivalDay);
}

// Session-local intervals. Only the overlap with previously unprocessed wall time counts.
export function createPace(){
  let speed=1,from=0;
  const intervals=[];
  return {
    get speed(){return speed;},
    set(value,now){
      if(![1,2,4].includes(value))throw Error('Geçersiz saat hızı');
      if(speed===value)return;
      if(speed>1&&now>from)intervals.push([from,now,speed]);
      from=now;speed=value;
    },
    extra(wall,now){
      const overlap=(a,b,x)=>Math.max(0,Math.min(now,b)-Math.max(wall,a))*(x-1);
      return intervals.reduce((sum,r)=>sum+overlap(...r),overlap(from,now,speed));
    },
    commit(wall){while(intervals.length&&intervals[0][1]<=wall)intervals.shift();}
  };
}
export const pace=createPace();
