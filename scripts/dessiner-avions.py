"""Dessin vectoriel des trois avions du club. Même lumière, mêmes vitres, même hélice, même ligne de sol.
Coordonnées relevées sur les images d'origine du site.

Usage : python3 scripts/dessiner-avions.py <police immatriculation> <police TOBAGO> assets/images
Polices d'origine : Barlow Semi Condensed 700 et Barlow 800 (licence libre OFL), converties en tracés.
"""
import sys, zlib
from fontTools.ttLib import TTFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen

FONTS = {'reg': sys.argv[1], 'mark': sys.argv[2]}
OUT = sys.argv[3]
cache = {}


def text(s, x, y, width, height, kind='reg'):
    """Lettres converties en tracés : aucune police à charger."""
    font = cache.setdefault(kind, TTFont(FONTS[kind]))
    glyphs, cmap, hmtx = font.getGlyphSet(), font.getBestCmap(), font['hmtx']
    cap = font['OS/2'].sCapHeight
    total = sum(hmtx[cmap[ord(c)]][0] for c in s)
    first, last = cmap[ord(s[0])], cmap[ord(s[-1])]
    sx, sy = width / total, height / cap
    out, at = [], 0
    for c in s:
        g = cmap[ord(c)]
        pen = SVGPathPen(glyphs, ntos=lambda v: f'{v:.1f}'.rstrip('0').rstrip('.'))
        glyphs[g].draw(TransformPen(pen, (sx, 0, 0, -sy, x + at * sx, y)))
        out.append(pen.getCommands())
        at += hmtx[g][0]
    return ' '.join(out)


def grad(i, stops, x1, y1, x2, y2):
    s = ''.join(f'<stop offset="{o}" stop-color="{c}"' + (f' stop-opacity="{a[0]}"' if a else '') + '/>' for o, c, *a in stops)
    return f'<linearGradient id="{i}" gradientUnits="userSpaceOnUse" x1="{x1}" y1="{y1}" x2="{x2}" y2="{y2}">{s}</linearGradient>'


def common(extra=''):
    extra += grad('far', [(0, '#aab1bb'), (1, '#6f7783')], 0, 650, 0, 716)
    return f'''<defs>
<filter id="b6" x="-20%" y="-40%" width="140%" height="180%"><feGaussianBlur stdDeviation="6"/></filter>
<filter id="b14" x="-20%" y="-60%" width="140%" height="220%"><feGaussianBlur stdDeviation="14"/></filter>
<filter id="b3" x="-30%" y="-60%" width="160%" height="220%"><feGaussianBlur stdDeviation="3"/></filter>
{grad('tyre', [(0, '#4a4d54'), (.45, '#26282d'), (1, '#0e0f12')], 0, 680, 0, 745)}
{grad('blade', [(0, '#17181c'), (.55, '#5b6069'), (1, '#1d1f24')], 0, 0, 16, 0)}
{grad('glass', [(0, '#26303c'), (.45, '#4d606f'), (1, '#93a9b6')], 0, 412, 0, 512)}
{extra}</defs>'''


def wheel(x, y, r=28, rim=False):
    hub = f'''<circle cx="{x}" cy="{y}" r="{r*.56:.1f}" fill="#c4c9d1"/><circle cx="{x}" cy="{y}" r="{r*.44:.1f}" fill="#8b929d"/>
<circle cx="{x}" cy="{y}" r="{r*.2:.1f}" fill="#dfe3e8"/><path d="M{x-r*.5:.1f} {y-r*.1:.1f}A{r*.52:.1f} {r*.52:.1f} 0 0 1 {x+r*.2:.1f} {y-r*.48:.1f}" fill="none" stroke="#fff" stroke-width="2" opacity=".8"/>''' if rim else ''
    return f'''<circle cx="{x}" cy="{y}" r="{r-.8:.1f}" fill="url(#tyre)" stroke="#7b828d" stroke-width="1.6"/><path d="M{x-r*.8:.1f} {y-r*.35:.1f}A{r*.88:.1f} {r*.88:.1f} 0 0 1 {x+r*.55:.1f} {y-r*.68:.1f}" fill="none" stroke="#7b808a" stroke-width="2.4" opacity=".55"/>{hub}'''


def prop(x, y, up=146):
    one = f'M-7 -24C-10 -50 -9 -86 -3.500 -{up-10}C-2 -{up-2} 3 -{up} 4.500 -{up-8}C8 -{up-50} 9 -62 7 -24Z'
    tip = f'M-4.600 -{up-24}L-3.400 -{up-10}C-2 -{up-2} 3 -{up} 4.500 -{up-8}L6.200 -{up-24}Z'
    b = f'<path d="{one}" fill="url(#blade)" stroke="#7b828d" stroke-width="1.5"/><path d="{tip}" fill="#e3b341" stroke="#a87d1d" stroke-width="1"/>'
    return f'<g transform="translate({x} {y})"><g>{b}</g><g transform="rotate(180)">{b}</g></g>'


def rim(d):
    return (f'<path d="{d}" fill="none" stroke="#5d6674" stroke-width="13" opacity=".3" filter="url(#b3)"/>'
            f'<path d="{d}" fill="none" stroke="#6b7482" stroke-width="2.6" opacity=".75"/>')


def paint(d, fill, extra=''):
    return f'<path d="{d}" fill="{fill}" {extra}/>'


def line(d, w=1.3, c='#59616d', o=.55):
    return f'<path d="{d}" fill="none" stroke="{c}" stroke-width="{w}" stroke-linecap="round" stroke-linejoin="round" opacity="{o}"/>'


def window(d, seats='', shine=''):
    """Vitre : même verre partout, sièges en silhouette, reflet, joint sombre."""
    i = f'w{zlib.crc32(d.encode()) % 99999}'
    return f'''<clipPath id="{i}"><path d="{d}"/></clipPath><path d="{d}" fill="url(#glass)"/><g clip-path="url(#{i})">{seats}{shine}</g>
<path d="{d}" fill="none" stroke="#1c222b" stroke-width="3.4" stroke-linejoin="round"/>'''


def svg(body, title):
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="44 262 1424 492" role="img" aria-label="{title}">{body}</svg>'


# ————— Cessna —————
C_BODY = ('M61 311C60 305 64 304.500 72 304L150 299.500C163 298.500 170 301 179 310L294 434C318 459 342 469 376 470.500L560 481L664 485'
          'C684 486 694 484 706 477L757 449C776 440 790 436 800 420L1000 388C1030 386 1046 390 1063 397C1108 415 1138 438 1166 462'
          'L1180 464.500C1262 467 1322 473 1381 488L1381 547C1357 585 1318 612 1262 631C1232 640 1208 643 1180 645L1085 650L960 652.500'
          'C910 652 880 648 840 642L560 612L236 578C190 573 158 564 131 550L131 507C131 492 127 480 120 461L100 398Z')
C_TIP = 'M722 397.500C745 390 768 388 790 384C850 372 900 365 945 364.500C985 365.500 1006 374 1009 382.500C1009 388 1000 390.500 990 392.500C950 399 860 400.500 800 400.500L732 400C725 400 721 399 722 397.500Z'
C_UNDER = 'M730 399L800 400.500C870 400.500 950 399 992 392L1009 384C1032 385 1050 391 1063 397C1067 410 1060 417 1044 421L985 429C910 435 860 437.500 815 437.500L758 437C748 436 745 431 742 423Z'
C_STAB = 'M84 548C118 541 152 536 192 533.500C240 530 280 531 303 535.500C316 538.500 317 545 306 547.500C280 551 200 550.500 130 550.500Z'
C_PANT = 'M806 697C808 684 815 679 828 676L878 664C914 656 940 663 956 677C968 687 974 693 974 698C968 710 956 717 942 720C920 725 894 723 872 721L828 716C812 713 806 708 806 697Z'
C_NPANT = 'M1168 699C1170 687 1178 683 1190 680L1222 672C1250 667 1272 675 1284 686C1292 693 1295 697 1294 701C1288 712 1276 717 1262 719C1240 722 1214 720 1190 717C1174 714 1168 709 1168 699Z'
C_BELLY = 'M120 556C158 572 200 578 236 581L560 615L840 645C900 655 960 656 1085 653L1180 648C1260 643 1330 615 1384 549'


def cessna(name, label, tip, spin, livery, reg, nose_pant):
    seats = '''<path d="M905 508V486C905 474 912 468 926 468H940C952 468 958 478 960 490L964 508Z" fill="#171c24" opacity=".8"/>'''
    shine = lambda a, b: f'<path d="M{a} 430L{a+26} 430L{a+b} 520L{a+b-26} 520Z" fill="#fff" opacity=".2"/><path d="M{a+36} 430L{a+43} 430L{a+b+17} 520L{a+b+10} 520Z" fill="#fff" opacity=".16"/>'
    d = common(
        grad('skin', [(0, '#e6e9ee'), (.3, '#f4f5f8'), (.55, '#fdfdfe'), (1, '#e6e9ed')], 0, 300, 0, 640)
        + grad('tip', tip, 0, 364, 0, 401)
        + grad('under', [(0, '#8e96a2'), (.35, '#c3c9d1'), (1, '#e6e9ed')], 0, 396, 0, 438)
        + grad('strut', [(0, '#a7aeb8'), (.4, '#ffffff'), (1, '#b2b9c3')], 1000, 520, 1052, 510)
        + grad('pant', [(0, '#ffffff'), (.5, '#eceef2'), (1, '#9ea5b0')], 0, 660, 0, 724)
        + grad('stab', [(0, '#ffffff'), (.5, '#e7eaee'), (1, '#8d95a1')], 0, 531, 0, 551)
        + grad('spin', spin, 0, 488, 0, 547)
        + f'<clipPath id="body"><path d="{C_BODY}"/></clipPath>')
    wheelnose = f'''{wheel(1231, 714, 28)}<path d="M1217 640L1240 640L1238 676L1222 676Z" fill="#b9c0c9"/><path d="M1222 640L1229 640L1228 676L1224 676Z" fill="#fff" opacity=".7"/>
{paint(C_NPANT, 'url(#pant)', 'stroke="#7c8592" stroke-opacity=".6" stroke-width="1.2"')}{line('M1170 699C1210 696 1254 696 1292 700', 1.2)}<circle cx="1232" cy="707" r="3.600" fill="#8b929d"/>''' if nose_pant else f'''
<path d="M1196 668L1222 648" stroke="#8b929d" stroke-width="7" stroke-linecap="round"/><path d="M1196 667L1221 647.500" stroke="#dfe3e8" stroke-width="2.400" stroke-linecap="round"/>
<path d="M1219 640L1236 640L1234 676L1222 676Z" fill="#a8afb9"/><path d="M1223 640L1228 640L1227 676L1225 676Z" fill="#fff" opacity=".75"/>
{wheel(1231, 714, 28, True)}<path d="M1221 672L1235 672L1238 712C1238 719 1226 719 1225 712Z" fill="#c9ced6"/><path d="M1225 674L1229 674L1231 712L1228 712Z" fill="#fff" opacity=".8"/><circle cx="1231.500" cy="713" r="4" fill="#59616d"/>'''
    return svg(d + f'''
<g opacity=".95"><path d="M926 640L948 640L950 676L932 676Z" fill="#7e8692"/><g transform="translate(118 20) scale(.9 .95)"><path d="{C_PANT}" fill="url(#far)"/></g></g>
{prop(1401, 517)}
<path d="M147 300C148 291 167 291 168 301Z" fill="#c22a26"/><path d="M152 296C154 293 158 292.500 160 293" stroke="#ff9d94" stroke-width="2" fill="none" stroke-linecap="round"/>
<path d="M1284 618L1306 606L1302 634C1298 639 1291 639 1288 634Z" fill="#8b929d"/><ellipse cx="1295" cy="635" rx="7" ry="2.600" fill="#23262c"/>
<path d="{C_BODY}" fill="url(#skin)"/>
<g clip-path="url(#body)">{livery}
<path d="M700 640C760 560 800 470 1010 440L1070 660L700 660Z" fill="#5d6674" opacity=".13" filter="url(#b14)"/>
<path d="{C_BELLY}" fill="none" stroke="#39424f" stroke-width="44" opacity=".42" filter="url(#b14)"/>
<path d="{C_BELLY}" fill="none" stroke="#222a35" stroke-width="12" opacity=".34" filter="url(#b6)"/>
<path d="M380 490L664 502C700 503 720 505 760 512" fill="none" stroke="#fff" stroke-width="11" opacity=".75" filter="url(#b6)"/>
<path d="M1186 482C1260 484 1320 491 1376 505" fill="none" stroke="#fff" stroke-width="9" opacity=".42" filter="url(#b3)"/>
<path d="M184 322L300 446C318 462 338 470 372 474" fill="none" stroke="#fff" stroke-width="5" opacity=".38" filter="url(#b3)"/>
<path d="M100 400C118 450 130 480 131 548" fill="none" stroke="#39424f" stroke-width="10" opacity=".22" filter="url(#b6)"/>
<path d="M214 520L372 512" fill="none" stroke="#39424f" stroke-width="5" opacity=".16" filter="url(#b3)"/>{rim(C_BODY)}</g>
{line('M84 323.500L109 322.500L216 516C218 522 212 525 200 527L178 530', 1.7, '#2f3742', .6)}{line('M150 319L298 515', 1.1)}{line('M90 336L178 530', 1, '#59616d', .35)}
{line('M889 441C887 510 889 560 893 592C896 612 904 618.500 918 618.500L1058 618.500', 1.7)}{line('M1020 424L1090 610', 1.1, '#59616d', .4)}{line('M1178 466L1183 645', 1.6)}{line('M560 612C566 570 566 520 562 482', 1, '#59616d', .28)}{line('M726 494C722 540 722 590 728 630', 1, '#59616d', .28)}
<g fill="#59616d" opacity=".5"><circle cx="1174" cy="492" r="1.700"/><circle cx="1175" cy="522" r="1.700"/><circle cx="1176" cy="554" r="1.700"/><circle cx="1177" cy="586" r="1.700"/><circle cx="1178" cy="614" r="1.700"/></g>{reg}
<rect x="898" y="517" width="18" height="4.400" rx="2.200" fill="#fff" stroke="#59616d" stroke-width="1"/><rect x="1023" y="631" width="13" height="3.400" rx="1.700" fill="#fff" stroke="#59616d" stroke-width=".8"/>
{window('M694 483L756 450C761 449 760 454 757 459C744 478 736 486 728 494C718 500 706 494 694 483Z', '', '<path d="M700 486L752 452L740 452L696 480Z" fill="#fff" opacity=".22"/>')}
{window('M753 495C755 481 768 470 786 458C800 451 836 450 866 447C873 447 876 450 876 458L877 498C877 505 874 507 868 507L762 500.500C755 500 752 499 753 495Z', '<path d="M800 508V488C800 478 806 474 818 474H834C844 474 850 482 851 492L853 508Z" fill="#171c24" opacity=".7"/>', shine(786, -36))}
{window('M897 453C897 448 899 446 905 445.500L1001 438L1016 493C1017 498 1014 500.500 1008 501L909 507C902 507 899 505 899 499Z', seats, shine(958, -40))}
{window('M1038 429C1056 423 1066 413 1064 398C1110 416 1138 439 1165 462C1136 484 1108 494 1071 497.500C1063 498 1059 496 1056 490Z', '<path d="M1086 500C1084 476 1088 460 1106 456C1122 458 1132 466 1140 474L1130 500Z" fill="#171c24" opacity=".62"/><path d="M1134 482C1132 466 1138 458 1150 460L1170 470L1150 492Z" fill="#171c24" opacity=".62"/>', '<path d="M1064 398C1100 412 1136 438 1162 461L1152 461C1124 440 1094 424 1066 414Z" fill="#fff" opacity=".42"/><path d="M1048 428L1060 424L1086 496L1074 498Z" fill="#fff" opacity=".18"/>')}
<path d="{C_UNDER}" fill="url(#under)" stroke="#7c8592" stroke-opacity=".6" stroke-width="1.2"/>{line('M786 401L803 432C806 436 810 437 816 437', 1.5)}{line('M870 406C872 416 872 426 870 434M892 405C890 416 891 426 894 433', 1, '#59616d', .35)}
<path d="M744 430C800 434 900 432 1046 418" fill="none" stroke="#fff" stroke-width="2.400" opacity=".7"/><path d="M1010 385C1032 386 1050 391 1062 397" fill="none" stroke="#fff" stroke-width="2.400" opacity=".8"/>
<path d="{C_TIP}" fill="url(#tip)"/><path d="M742 393C800 383 880 370 945 369.500C970 370 990 375 1000 380" fill="none" stroke="#fff" stroke-width="3.200" opacity=".5" stroke-linecap="round"/>{line('M788 385L789 400M940 365L941 398', 1.2, '#0c1538', .5)}
<path d="M984 374C996 376 1004 379 1007 383C1002 387 994 388.500 986 389C983 384 982.500 379 984 374Z" fill="#dff3ea" stroke="#0c1538" stroke-opacity=".5" stroke-width="1.200"/><path d="M988 377C994 378 999 380 1002 382" stroke="#fff" stroke-width="2.200" fill="none" stroke-linecap="round"/>
<path d="M1062 634C1060 622 1068 616 1080 618C1094 622 1099 634 1096 644C1092 650 1078 650 1070 645Z" fill="#dfe3e8" stroke="#59616d" stroke-opacity=".5" stroke-width="1"/>
<path d="M994 421L1017 418L1084 626C1087 638 1080 643 1072 643C1064 642 1060 637 1057 629Z" fill="url(#strut)"/>{line('M994 421L1057 629C1060 637 1064 642 1072 643', 1, '#59616d', .5)}
<path d="M876 636C880 626 892 623 908 623L924 623C938 624 944 632 942 642C936 640 928 641 924 646L924 668L895 668L895 646C890 640 884 640 876 636Z" fill="#eef0f3" stroke="#59616d" stroke-opacity=".4" stroke-width="1"/><path d="M913 646L924 646L924 668L915 668Z" fill="#59616d" opacity=".28"/>
{wheel(906, 714, 28)}<path d="{C_PANT}" fill="url(#pant)" stroke="#7c8592" stroke-opacity=".6" stroke-width="1.2"/>{line('M808 697C860 695 920 696 972 699', 1.3)}<circle cx="906" cy="707" r="3.800" fill="#8b929d"/><path d="M830 682L880 670C905 665 925 667 940 674" fill="none" stroke="#fff" stroke-width="4" opacity=".9" stroke-linecap="round" filter="url(#b3)"/>
{wheelnose}
<path d="{C_STAB}" fill="url(#stab)" stroke="#7c8592" stroke-opacity=".6" stroke-width="1.2"/><path d="M110 551C180 556 260 556 306 549" fill="none" stroke="#10151d" stroke-width="6" opacity=".25" filter="url(#b3)"/>
<path d="M1382 487.500C1372 491 1369 503 1369 517.500C1369 532 1372 544 1382 547.500Z" fill="#16181d"/>
<path d="M1381 488.500C1398 487.500 1410 491 1424 499C1440 507 1450 512 1455 517C1450 523 1438 530 1424 537C1410 544 1398 548 1381 546.500Z" fill="url(#spin)" stroke="#5d6674" stroke-opacity=".55" stroke-width="1.200"/><path d="M1388 496C1404 496 1424 504 1438 512" fill="none" stroke="#fff" stroke-width="4" opacity=".65" stroke-linecap="round" filter="url(#b3)"/>
''', label)


BLUE, NAVY, RED, INK = '#1f57b3', '#13256f', '#c3121f', '#2b313c'
ghke = cessna('F-GHKE', 'Cessna F-GHKE',
    [(0, '#4f8dee'), (.35, '#2763cc'), (1, '#143f8f')], [(0, '#ffffff'), (.5, '#eef0f4'), (1, '#9098a4')],
    paint('M40 290H420L378 470.500C344 470 318 466 300 450L186 329C174 317 164 317.500 150 318.500L60 325.500Z', BLUE)
    + paint('M126 518.500L344 520C356 520.500 361 523 366 529L403 573.500L126 578Z', BLUE) + paint('M126 546.500L352 546.500L359 552H126Z', '#f3f5f8')
    + paint('M1092 497C1136 486 1154 474 1167 461L1180 463L1390 480V505C1290 498 1190 496 1092 497Z', BLUE)
    + paint('M656 530.500L1390 519.500V532.500L661 543.500Z', BLUE) + paint('M664 549.500L1390 537.500V550.500L670 562Z', BLUE),
    paint(text('F-GHKE', 402, 575, 246, 52), BLUE), False)

gbqh = cessna('F-GBQH', 'Cessna F-GBQH',
    [(0, '#4c63c4'), (.35, '#1b3390'), (1, '#0c1a55')], [(0, '#4c63c4'), (.45, '#1b3390'), (1, '#0a1443')],
    paint('M60 366C130 371 190 397 246 444C286 480 320 517 391 563C424 584 458 598 497 607L289 590L262 552C236 520 196 494 60 488Z', NAVY)
    + paint('M60 409C140 410 180 430 214 454C236 470 252 481 266 496C236 474 200 452 168 444C140 437 110 436 60 436Z', '#f6f7f9')
    + paint('M156 364C196 374 226 396 254 420C286 450 306 478 330 494C344 503 360 507 386 508.500C352 512 332 506 314 492C292 474 276 450 248 427C220 402 192 380 156 364Z', RED)
    + paint('M1092 497C1136 486 1154 474 1167 461L1180 463L1390 480V560L1357 584C1306 540 1236 512 1092 497Z', NAVY)
    + paint('M704 552C760 567 820 573 886 572C950 570 1000 556 1046 540C1090 526 1140 522 1180 531C1214 539 1238 556 1262 575C1232 559 1206 549 1176 545C1138 540 1094 543 1052 557C1004 573 950 586 886 586C820 586 760 574 704 552Z', RED),
    paint(text('F-GBQH', 440, 580, 246, 50), NAVY), True)

# ————— Tobago —————
T_BODY = ('M132 275C133 268 138 265.500 146 265L208 263.500C232 264 241 278 252 297L352 437C376 468 396 478 424 478C470 474 560 450 640 437'
          'C720 418 800 411 880 410.500L968 411.500C984 412 994 414 1006 420C1040 436 1064 452 1088 467L1098 468C1180 471 1270 481 1357 493'
          'L1357 547C1334 586 1300 602 1254 607L1100 618L1000 624L880 630L700 618L560 601L272 567L206 560C198 559 195.500 554 196 543L204 511Z')
T_TIP = 'M706 595C716 590 724 588 736 585.500L850 565.500C892 559 926 561 942 570C952 577 953 584 946 588C930 593 890 594 850 594.500Z'
T_UNDER = 'M712 595.500L850 594.500C890 594 930 593 950 584C966 590 980 596 990 602C998 608 997 613 990 616C950 626 900 630 850 631L800 631C768 630 744 622 732 606Z'
T_CAN = ('M657 458C661 442 680 433 704 428C740 421 780 418.500 820 417.500L990 415.500C1030 430 1060 449 1088 467C1080 482 1074 494 1066 504'
         'C1061 511 1056 514.500 1046 514.500L820 513.500C770 511 726 502 690 487C668 476 657 468 657 458Z')
T_STAB = 'M74 538C100 530 140 525.500 192 523L246 517C266 516 279 521 279 528C278 534 268 537 250 538L110 541.500C92 542 80 541 74 538Z'
T_PANT = 'M768 704C776 697 790 693 806 689L848 680C860 677 864 668 864 656V628H905V656C905 668 908 674 916 680C928 689 932 697 931 704C928 716 912 722 896 725C872 729 840 729 818 725C794 720 778 714 768 704Z'
T_NPANT = 'M1111 701C1118 692 1134 686 1154 682C1176 678 1184 672 1184 656L1174 612H1212L1221 652C1224 666 1232 671 1246 676C1264 683 1273 692 1272 701C1266 712 1250 717 1230 719C1200 722 1168 721 1144 717C1126 713 1116 708 1111 701Z'
T_BELLY = 'M196 562L272 571L560 605L700 622L880 634L1000 628L1100 622L1254 611C1310 604 1340 586 1362 548'


def tobago():
    d = common(
        grad('skin', [(0, '#e6e9ee'), (.3, '#f4f5f8'), (.55, '#fdfdfe'), (1, '#e6e9ed')], 0, 270, 0, 630)
        + grad('tip', [(0, '#ff5a5e'), (.35, '#d8121f'), (1, '#8d0812')], 0, 561, 0, 596)
        + grad('under', [(0, '#8e96a2'), (.35, '#b9c0c9'), (1, '#e2e6ea')], 0, 590, 0, 632)
        + grad('pant', [(0, '#dfe3e8'), (.55, '#ffffff'), (1, '#9ea5b0')], 0, 630, 0, 728)
        + grad('stab', [(0, '#ffffff'), (.5, '#e7eaee'), (1, '#8d95a1')], 0, 516, 0, 542)
        + grad('spin', [(0, '#ff5a5e'), (.45, '#d8121f'), (1, '#7f0710')], 0, 492, 0, 555)
        + f'<clipPath id="body"><path d="{T_BODY}"/></clipPath><clipPath id="pt"><path d="{T_PANT}"/></clipPath><clipPath id="np"><path d="{T_NPANT}"/></clipPath>')
    shine = lambda a, b: f'<path d="M{a} 420L{a+24} 420L{a+b} 510L{a+b-24} 510Z" fill="#fff" opacity=".2"/><path d="M{a+34} 420L{a+41} 420L{a+b+17} 510L{a+b+10} 510Z" fill="#fff" opacity=".16"/>'
    return svg(d + f'''
<g opacity=".95"><path d="M906 628H930V662H908Z" fill="#7e8692"/><path d="M852 690C870 672 900 660 930 660C950 664 962 674 963 686C960 702 944 712 924 714L852 712Z" fill="url(#far)"/></g>
{prop(1374, 523)}
<path d="{T_BODY}" fill="url(#skin)"/>
<g clip-path="url(#body)">
{paint('M120 260H178L252 510L200 516Z', RED)}{paint('M183 260H218L296 508H259Z', INK)}{line('M180.500 260L255.500 510', 1.4, INK, .8)}
{paint('M250 517C262 508 280 506 296 505C304 517 322 519.500 340 519.500H370L371 540H190V528Z', INK)}{paint('M190 540.500L371 539.500L374 562.500L262 566L190 566Z', RED)}
{paint('M634 526H1370V535H636Z', INK)}{paint('M636.500 535H1117V555.500H641Z', RED)}{paint('M1117 539H1370V543.500H1117Z', RED)}
<path d="M700 620C760 560 820 520 1000 515L1040 640L700 640Z" fill="#5d6674" opacity=".1" filter="url(#b14)"/>
<path d="{T_BELLY}" fill="none" stroke="#39424f" stroke-width="44" opacity=".42" filter="url(#b14)"/><path d="{T_BELLY}" fill="none" stroke="#222a35" stroke-width="12" opacity=".34" filter="url(#b6)"/>
<path d="M430 492C500 486 580 464 650 452" fill="none" stroke="#fff" stroke-width="12" opacity=".8" filter="url(#b6)"/><path d="M1104 486C1180 488 1270 498 1350 509" fill="none" stroke="#fff" stroke-width="12" opacity=".85" filter="url(#b6)"/>
<path d="M246 300L350 446C372 472 396 484 424 484" fill="none" stroke="#39424f" stroke-width="6" opacity=".16" filter="url(#b3)"/><path d="M134 280L206 512" fill="none" stroke="#39424f" stroke-width="10" opacity=".28" filter="url(#b6)"/>
<path d="M300 507L392 490" fill="none" stroke="#39424f" stroke-width="5" opacity=".2" filter="url(#b3)"/>{rim(T_BODY)}</g>
{paint(text('F-GSZA', 383, 557, 246, 50), INK)}{paint(text('TOBAGO', 1128, 578, 150, 23, 'mark'), RED)}
{line('M298 507L390 489V474', 1.2)}{line('M138 292L236 288', 1.1, '#111', .35)}{line('M814 514V584', 1.3)}{line('M1018 514C1026 524 1026 530 1026 584H962', 1.3)}{line('M1097 468V618', 1.6)}{line('M668 585H724', 1, '#59616d', .4)}
<circle cx="824" cy="521" r="3.600" fill="#dfe3e8" stroke="#2b313c" stroke-width="1.400"/><rect x="833" y="518" width="32" height="8" rx="1.500" fill="#16181d"/><circle cx="1103" cy="513" r="1.900" fill="#59616d" opacity=".6"/>
<path d="M1329 529C1331 516 1336 511 1342 511C1347 512 1348 518 1348 529Z" fill="#59616d"/><path d="M1333 527C1335 518 1338 515 1342 515" stroke="#dfe3e8" stroke-width="2" fill="none"/>
<path d="{T_CAN}" fill="#1d232d"/>
{window('M703 461C705 449 722 444 744 440.500L786 435C791 434.500 794 436 794.500 441L798 494C798 499 795 500 790 499.500C764 497 742 488 724 479C710 472 702 467 703 461Z', '', shine(770, -40))}
{window('M826 436C826 431 829 429 834 429L894 428.500C900 428.500 903 431 903 437V499C903 504 900 506 895 506H836C830 506 828 503 828 498Z', '<path d="M836 508V480C836 466 842 458 852 457C864 457 870 466 872 478L880 508Z" fill="#171c24" opacity=".8"/>', shine(872, -40))}
{window('M917 434C917 429 919 427 924 427L950 426.500C957 426.500 961 429 964 435L994 494C997 502 994 505.500 986 505.500H924C919 505.500 917 503 917 498Z', '<path d="M934 508V482C934 470 941 464 950 465C960 467 964 474 966 484L972 508Z" fill="#171c24" opacity=".62"/>', shine(974, -40))}
{window('M987 421C1024 434 1054 452 1081 468C1074 480 1068 488 1062 495C1059 499 1056 500 1050 500H1036C1029 500 1026 497 1023 491Z', '<path d="M1034 502C1036 482 1042 466 1054 462L1076 470L1060 502Z" fill="#171c24" opacity=".5"/>', '<path d="M989 422C1024 434 1054 452 1080 468L1068 468C1044 453 1018 440 994 434Z" fill="#fff" opacity=".4"/>')}
<path d="M662 452C680 434 740 424 820 421L986 419" fill="none" stroke="#fff" stroke-width="2.600" opacity=".35"/>
<path d="{T_UNDER}" fill="url(#under)" stroke="#7c8592" stroke-opacity=".6" stroke-width="1.2"/>{line('M736 604C780 612 850 612 940 604', 1, '#59616d', .4)}<path d="M746 620C800 629 900 627 990 611" fill="none" stroke="#fff" stroke-width="2.400" opacity=".7"/>
<path d="{T_TIP}" fill="url(#tip)"/><path d="M740 589L850 570.500C885 565 915 566 930 571" fill="none" stroke="#fff" stroke-width="3.200" opacity=".5" stroke-linecap="round"/><path d="M880 568H896V575C896 577 894 577.500 892 577H884C881 577 880 574 880 568Z" fill="#f4ecc4" stroke="#fff" stroke-width="1.600"/>
{wheel(868, 714, 28)}<path d="{T_PANT}" fill="url(#pant)" stroke="#7c8592" stroke-opacity=".6" stroke-width="1.2"/><g clip-path="url(#pt)">{paint('M760 700.500L940 695.500V704.500L760 709.500Z', RED)}<path d="M893 628H908V680H896Z" fill="#59616d" opacity=".22" filter="url(#b3)"/></g><circle cx="868" cy="715" r="3.400" fill="#59616d"/>
{wheel(1206, 714, 28)}<path d="{T_NPANT}" fill="url(#pant)" stroke="#7c8592" stroke-opacity=".6" stroke-width="1.2"/><g clip-path="url(#np)">{paint('M1100 699L1290 692.500V700.500L1100 706.500Z', RED)}<path d="M1202 612H1216L1224 664H1210Z" fill="#59616d" opacity=".22" filter="url(#b3)"/></g><circle cx="1206" cy="711" r="3.400" fill="#59616d"/>
<path d="{T_STAB}" fill="url(#stab)" stroke="#7c8592" stroke-opacity=".6" stroke-width="1.2"/><path d="M110 543C170 546 240 545 276 535" fill="none" stroke="#10151d" stroke-width="5" opacity=".25" filter="url(#b3)"/>
<path d="M1357 491.500C1376 491 1392 496 1408 504C1424 512 1436 520 1441 526C1434 532 1420 540 1404 546C1388 552 1374 555.500 1357 555.500Z" fill="url(#spin)"/><path d="M1364 500C1384 500 1408 509 1424 519" fill="none" stroke="#fff" stroke-width="4.500" opacity=".6" stroke-linecap="round" filter="url(#b3)"/>{line('M1362 492V555', 1.3, '#3d0207', .5)}
''', 'Socata Tobago F-GSZA')


for n, s in (('F-GHKE', ghke), ('F-GBQH', gbqh), ('F-GSZA', tobago())):
    import re
    s = re.sub(r'(\.\d*?[1-9])0+(?=[^\d])', r'\1', re.sub(r'>\s+<', '><', s)).replace('\n', '')
    open(f'{OUT}/avion-{n}.svg', 'w').write(s)
    print(n, len(s))
