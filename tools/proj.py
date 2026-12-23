import math
LON0,LAT0=37.6190,55.7510
KX=111320*math.cos(math.radians(LAT0)); KY=111200.0
def P(lon,lat): return ((lon-LON0)*KX, -(lat-LAT0)*KY)   # x east, z south (metres)
def inv(x,z): return (LON0+x/KX, LAT0-z/KY)
