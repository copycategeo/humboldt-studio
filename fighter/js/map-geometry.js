const geo = WORLD_TOPOLOGY,
  arcs = geo.arcs.map((a) => {
    let x = 0,
      y = 0;
    return a.map(([i, j]) => [
      (x += i) * geo.transform.scale[0] + geo.transform.translate[0],
      (y += j) * geo.transform.scale[1] + geo.transform.translate[1],
    ]);
  });
const lands = geo.objects.countries.geometries
  .filter((g) => g.id != "010")
  .map((g) => {
    let p = new Path2D(),west=Infinity,east=-Infinity,south=Infinity,north=-Infinity;
    for (let poly of g.type == "Polygon" ? [g.arcs] : g.arcs)
      for (let ring of poly) {
        let first = true,
          prev;
        for (let i of ring)
          for (let [x, y] of i < 0 ? arcs[~i].slice().reverse() : arcs[i]) {
            if (first) p.moveTo(x, -y);
            else {
              while (x - prev > 180) x -= 360;
              while (x - prev < -180) x += 360;
              p.lineTo(x, -y);
            }
            west=Math.min(west,x);east=Math.max(east,x);
            south=Math.min(south,y);north=Math.max(north,y);
            prev = x;
            first = false;
          }
        p.closePath();
      }
    return [+g.id,p,west,east,south,north];
  });
