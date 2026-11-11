local root = app.params['root']
assert(root, 'root parameter required')
local dataName = app.params['data'] or 'drawing-data.json'
local file = assert(io.open(root .. '/' .. dataName, 'r'))
local data = json.decode(file:read('*a'))
file:close()
local job = data.jobs[1]
local sprite = Sprite(job.width, job.height, ColorMode.RGB)
local names = { 'Suelo-cultivo', 'Cuerpo', 'Cara' }
sprite.layers[1].name = names[1]
local second = sprite:newLayer()
second.name = names[2]
local third = sprite:newLayer()
third.name = names[3]
local palette = Palette(14)
palette:setColor(0, Color { r = 0, g = 0, b = 0, a = 0 })
local keys = { 'o', 'k', 'd', 'g', 'l', 'h', 't', 'b', 'a', 'y', 'w', 'r', 'v' }
local colors = {}
for index, key in ipairs(keys) do
  local hex = job.palette[key]:sub(2)
  local color = Color {
    r = tonumber(hex:sub(1, 2), 16),
    g = tonumber(hex:sub(3, 4), 16),
    b = tonumber(hex:sub(5, 6), 16),
    a = 255,
  }
  colors[key] = color.rgbaPixel
  palette:setColor(index, color)
end
sprite:setPalette(palette)
for frameIndex, layers in ipairs(job.frames) do
  if frameIndex > 1 then sprite:newEmptyFrame() end
  sprite.frames[frameIndex].duration = 0.1
  for layerIndex, rows in ipairs(layers) do
    local image = Image(job.width, job.height, ColorMode.RGB)
    for y, row in ipairs(rows) do
      for x = 1, #row do
        local key = row:sub(x, x)
        if key ~= '.' then image:drawPixel(x - 1, y - 1, assert(colors[key], key)) end
      end
    end
    sprite:newCel(sprite.layers[layerIndex], frameIndex, image, Point(0, 0))
  end
end
for _, tag in ipairs(job.tags) do
  local marker = sprite:newTag(tag.from, tag.to)
  marker.name = tag.name
end
sprite:saveAs(root .. '/' .. job.id .. '.aseprite')
sprite:close()
print(job.id .. ' editable listo')
