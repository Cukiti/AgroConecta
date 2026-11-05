local root=app.params['root'];assert(root)
local f=assert(io.open(root..'/manifest.json','r'));local manifest=json.decode(f:read('*a'));f:close()
for _,variant in ipairs({'on-light','on-dark'}) do
  local sheet=Sprite(336,192,ColorMode.RGB)
  local bg=variant=='on-light' and Color{r=247,g=248,b=242,a=255} or Color{r=36,g=92,b=64,a=255}
  sheet.layers[1].name='Fondo'
  local icons=sheet:newLayer();icons.name='Iconos'
  for frame=1,7 do
    if frame>1 then sheet:newEmptyFrame() end
    sheet.frames[frame].duration=frame==1 and 1.2 or 0.1
    local background=Image(336,192,ColorMode.RGB);background:clear(bg)
    sheet:newCel(sheet.layers[1],frame,background,Point(0,0))
    local image=Image(336,192,ColorMode.RGB)
    for index,asset in ipairs(manifest.assets) do
      local sprite=app.open(root..'/icons/'..asset.id..'-'..variant..'.aseprite')
      local x=((index-1)%7)*48+8
      local y=math.floor((index-1)/7)*48+8
      image:drawSprite(sprite,frame,Point(x,y))
      sprite:close()
    end
    sheet:newCel(icons,frame,image,Point(0,0))
  end
  sheet:saveAs(root..'/review/contact-'..variant..'.aseprite')
  sheet:close()
end
