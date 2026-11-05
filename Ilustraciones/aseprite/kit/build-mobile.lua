local root=assert(app.params['root'])
local source=app.open(root..'/../tree-corner-v3.aseprite')
assert(source and source.width==192 and source.height==160)
local sprite=Sprite(96,80,ColorMode.RGB)
sprite.layers[1].name='Sombra-suelo'
for _,name in ipairs({'Tronco-raices','Copa-sombras','Hojas-luz'}) do local l=sprite:newLayer();l.name=name end
sprite:setPalette(source.palettes[1])
for index=1,#source.frames do
 if index>1 then sprite:newEmptyFrame() end;sprite.frames[index].duration=0.1
 for li=1,4 do
  local im=Image(96,80,ColorMode.RGB)
  local cel=source.layers[li]:cel(index)
  if cel then
   for y=0,79 do for x=0,95 do
    local counts={};local best=0;local maximum=0;local opaque=0
    for oy=0,1 do for ox=0,1 do
     local sx=x*2+ox-cel.position.x;local sy=y*2+oy-cel.position.y
     if sx>=0 and sy>=0 and sx<cel.image.width and sy<cel.image.height then
      local pixel=cel.image:getPixel(sx,sy)
      if app.pixelColor.rgbaA(pixel)>0 then
       opaque=opaque+1;counts[pixel]=(counts[pixel] or 0)+1
       if counts[pixel]>maximum then best=pixel;maximum=counts[pixel] end
      end
     end
    end end
    -- Keep fine wooden roots; simplify isolated foliage highlights at half size.
    if opaque>0 and (li==2 or opaque>=2) then im:drawPixel(x,y,best) end
   end end
  end
  sprite:newCel(sprite.layers[li],index,im,Point(0,0))
 end
end
local idle=sprite:newTag(1,1);idle.name='idle';local breeze=sprite:newTag(2,13);breeze.name='breeze'
sprite:saveAs(root..'/tree-corner-mobile.aseprite');sprite:close();source:close()
print('Mobile tree complete')
