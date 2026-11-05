local root=app.params['root']
assert(root, 'root parameter required')
local file=assert(io.open(root..'/drawing-data.json','r'))
local data=json.decode(file:read('*a')); file:close()
for _,job in ipairs(data.jobs) do
  local sprite=Sprite(32,32,ColorMode.RGB)
  sprite.layers[1].name='Silueta'
  local second=sprite:newLayer();second.name='Volumen-luz'
  local third=sprite:newLayer();third.name='Efectos-estados'
  local palette=Palette(14)
  palette:setColor(0,Color{r=0,g=0,b=0,a=0})
  local keys={'o','k','d','g','l','h','t','b','a','y','w','r','v'}
  local colors={}
  for index,key in ipairs(keys) do
    local hex=job.palette[key]:sub(2)
    local color=Color{r=tonumber(hex:sub(1,2),16),g=tonumber(hex:sub(3,4),16),b=tonumber(hex:sub(5,6),16),a=255}
    colors[key]=color.rgbaPixel
    palette:setColor(index,color)
  end
  sprite:setPalette(palette)
  for frameIndex,layers in ipairs(job.frames) do
    if frameIndex>1 then sprite:newEmptyFrame() end
    sprite.frames[frameIndex].duration=0.1
    for layerIndex,rows in ipairs(layers) do
      local image=Image(32,32,ColorMode.RGB)
      for y,row in ipairs(rows) do
        for x=1,#row do
          local key=row:sub(x,x)
          if key~='.' then image:drawPixel(x-1,y-1,assert(colors[key],key)) end
        end
      end
      sprite:newCel(sprite.layers[layerIndex],frameIndex,image,Point(0,0))
    end
  end
  for _,tag in ipairs(job.tags) do
    local t=sprite:newTag(tag.from,tag.to);t.name=tag.name
  end
  sprite:saveAs(root..'/icons/'..job.id..'-'..job.variant..'.aseprite')
  sprite:close()
end
print('Aseprite editable sources complete: '..#data.jobs)
