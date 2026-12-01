---
# HOW TO ADD A BEFORE & AFTER (this file is ignored because its name starts with _)
#
# 1. Take the BEFORE and AFTER photos from the same spot and angle.
#    Landscape (sideways) works best. Avoid house numbers, number plates and faces.
# 2. Ask the customer if you can share them.
# 3. Put both photos in src/content/results/images/
#    e.g. 2027-01-como-lawn-before.jpg and 2027-01-como-lawn-after.jpg
#    then run:  npm run images   (shrinks them and removes GPS location data)
# 4. Copy this file, name it e.g. 2027-01-como-lawn.md (no underscore), fill it in.
# 5. Rebuild / push. The pair appears on the homepage and on the Services page.
title: Overgrown front lawn mowed and edged
service: lawn-mowing-and-edging     # must match a file name in src/content/services
before: ./images/2027-01-como-lawn-before.jpg
after: ./images/2027-01-como-lawn-after.jpg
beforeAlt: Long, patchy front lawn with grass over the path edges
afterAlt: The same lawn freshly mown with sharp, clean edges
suburb: Como
date: 2027-01-14
featured: true                     # show on the homepage
customerPermission: true
---
