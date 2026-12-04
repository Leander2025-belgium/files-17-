// Public weather grid only. Private headers, cookies and query parameters are never forwarded.
export async function onRequestGet(){
  try{
    const response=await fetch('https://api.wheaterflow.be/api/maps',{
      headers:{Accept:'application/json'},redirect:'error',signal:AbortSignal.timeout(22000)
    });
    if(!response.ok) throw new Error('map grid unavailable');
    const data=await response.json();
    if(!data.ok || !Array.isArray(data.grid) || !data.grid.length) throw new Error('invalid grid');
    return Response.json(data,{headers:{'Cache-Control':data.stale?'no-store':'public, max-age=60'}});
  }catch{
    return Response.json({ok:false,error:'map_grid_unavailable'},{status:503,headers:{'Cache-Control':'no-store'}});
  }
}
