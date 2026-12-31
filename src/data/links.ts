/**
 * Liens entre personnages : [A, lien, B, ch] se lit « A est … de B », visible à partir du chapitre `ch`.
 * Le lien inverse, la fratrie et les grands-parents sont déduits tout seuls (voir `src/ui/family.ts`).
 */
export type Kind = 'parent' | 'adopt' | 'grandparent' | 'ancestor' | 'spouse' | 'partner' | 'sibling' | 'sworn' | 'master' | 'lord' | 'creator' | 'model' | 'savior' | 'friend' | 'love' | 'rival' | 'enemy'
export type Link = [a: string, kind: Kind, b: string, ch: number]

/** Écriture courte : chaque ligne « A lien B C D · chapitre ». */
const rows = `
cobra parent vivi 142
titi parent vivi 215
cobra spouse titi 215
lili ancestor vivi 1085
lili ancestor cobra 1085
igaram friend vivi 111
chaka friend vivi 155
pell friend vivi 155
kohza friend vivi 163
carue friend vivi 111
toto parent kohza 163
luffy friend vivi 217
crocodile enemy vivi cobra 155
wapol spouse kinderella 440
wapol enemy dalton chopper hiluluk 145
hiluluk adopt chopper 141
kureha master chopper 141
kureha friend hiluluk 141

garp parent dragon 432
dragon parent luffy 432
garp grandparent luffy 431
ace sworn luffy 154
sabo sworn luffy ace 585
dadan adopt ace luffy sabo 585
roger parent ace 550
rouge parent ace 550
roger partner rouge 550
outlook parent sabo 585
didit parent sabo 585
outlook spouse didit 585
outlook adopt stelly 586
didit adopt stelly 586
stelly spouse sarie 823
makino friend luffy 1
woopslap friend luffy 1
shanks master luffy 1
rayleigh master luffy 597
higuma enemy luffy 1
hyogoro master luffy 950
tama friend luffy ace 914
bentham friend luffy 129
koby friend luffy 2
hancock love luffy 523
shirahoshi friend luffy 630

yasopp parent usopp 41
banchina parent usopp 41
yasopp spouse banchina 41
kaya friend usopp 23
merry friend kaya 24
kuro enemy kaya usopp 27
tamanegi friend usopp 23
piiman friend usopp 23
ninjin friend usopp 23

bellemere adopt nami nojiko 77
genzo friend nami bellemere 77
arlong enemy nami bellemere 78
koshiro parent kuina 5
kozaburo parent koshiro 1033
koshiro master zoro 5
kuina rival zoro 5
ryuma ancestor zoro ushimaru 1060
mihawk master zoro 597
mihawk rival shanks zoro 434
johnny friend zoro yosaku 42
yosaku friend zoro 42
perona friend zoro mihawk 597
zeff master sanji 45
gin friend sanji 52
patty friend sanji 45

judge parent sanji ichiji niji yonji reiju 841
sora parent sanji ichiji niji yonji reiju 852
judge spouse sora 852
pudding love sanji 902

olvia parent robin 392
clover master robin olvia 392
saul friend robin 393
saul friend kuzan 397
kuzan savior robin 397
spandine parent spandam 392
spandam enemy robin franky tom 377
crocodile rival luffy 210
tom master iceburg franky 353
iceburg friend franky 353
kokoro friend tom 353
kokoro grandparent chimney 322
mozu sibling kiwi 329
kaku friend roblucci 376
hattori friend roblucci 323
roblucci enemy luffy 427

laboon friend brook 489
yorki friend brook 489
crocus friend laboon 103
crocus friend roger 506
brook master gunko 1169
ryuma rival zoro 467
moria enemy luffy 482
moria enemy kaido 924
hogback love cindry 468

fishertiger friend jinbe 623
fishertiger savior koala 622
arlong sibling shyarly 611
hatchan friend arlong 70
camie friend hatchan pappag 496
neptune spouse otohime 621
neptune parent fukaboshi ryuboshi mamboshi shirahoshi 621
otohime parent fukaboshi ryuboshi mamboshi shirahoshi 621
hodyjones enemy otohime neptune luffy jinbe 633
vanderdecken enemy shirahoshi 612
aladdin friend jinbe 653
aladdin spouse praline 830

roger master baggy shanks 506
baggy rival shanks 506
rayleigh friend roger 506
gabanscopper friend roger rayleigh 966
shakky partner rayleigh 506
roger rival whitebeard garp 957
rocks enemy roger garp 957
shiki rival roger 530
rocks parent teach 1160
eris parent teach 1160
rocks spouse eris 1160
davyjones ancestor rocks 1154
davyjones ancestor teach 1160
garling parent shanks shamrock 1160
magnolia parent shanks shamrock 1160
gabanscopper spouse ripley 1140
gabanscopper parent collun 1140
ripley parent collun 1140
uta friend luffy 1057
shanks adopt uta 1057

whitebeard lord marco ace jozu vista thatch izo 552
teach enemy ace thatch whitebeard 441
akainu enemy ace whitebeard luffy 574
bakkin parent weevil 802
bakkin model stussy 1072
ace friend yamato 1000
marco friend ace 552
squardo enemy roger 551

garp master koby helmeppo 434
garp master kuzan 1081
sengoku friend garp tsuru 551
tsuru friend garp 551
sengoku adopt rosinante 764
morgan parent helmeppo 3
koby friend helmeppo 7
alvida enemy koby 2
hina friend smoker 172
tashigi friend smoker 97
akainu rival kuzan 650
borsalino friend vegapunk kuma 1113
drake friend koby 1080

homing parent doflamingo rosinante 763
rosinante savior law 767
rosinante friend law 764
doflamingo enemy law 763
doflamingo lord trebol diamante pica vergo sugar monet senorpink baby5 bellamy 749
vergo enemy law 673
sugar sibling monet 749
riku parent scarlett violet 721
kyros spouse scarlett 743
kyros parent rebecca 743
scarlett parent rebecca 721
diamante enemy scarlett kyros rebecca 743
chinjao grandparent sai boo 704
sai sibling boo 704
sai partner baby5 800
chinjao rival garp 716
gancho parent manshelly 717
kellyfunk sibling bobbyfunk 704
bartolomeo friend luffy 706
cavendish rival luffy 706

bigmom parent perospero katakuri daifuku oven amande montdor opera brulee smoothie cracker galette snack pudding flampe 834
bigmom parent chiffon lola praline 830
pound parent chiffon lola 847
bege spouse chiffon 825
bege parent pez 834
chiffon parent pez 834
streusen friend bigmom 867
carmel adopt bigmom 867
katakuri rival luffy 896
kaido friend bigmom 951
kaido parent yamato 984
kaido lord king queen jack 925
kaido enemy momonosuke oden luffy 972
ulti sibling pageone 977
king rival zoro 1036
queen rival sanji 1034

sukiyaki parent oden 1054
oden spouse toki 965
oden parent momonosuke 819
toki parent momonosuke 919
oden parent hiyori 945
toki parent hiyori 945
oden lord kinemon momonosuke 819
oden lord raizo inuarashi nekomamushi kanjuro 819
oden lord denjiro kawamatsu ashuradoji kikunojo shinobu 924
oden lord izo 963
kikunojo sibling izo 963
orochi enemy oden hiyori 945
kanjuro enemy oden momonosuke 974
higurashi friend orochi 970
yasuie adopt toko 943
yasuie friend oden 943
onimaru friend ushimaru 954
denjiro savior hiyori 1000
oden friend roger whitebeard 966
yamato friend momonosuke 1000
inuarashi friend nekomamushi 819
pedro friend carrot zepo 818
wanda friend carrot 804
zepo sibling bepo 818
bepo friend law 498
zunesha friend joyboy 1043

ginny parent bonney 1098
kuma adopt bonney 1098
ginny love kuma 1097
ivankov friend kuma ginny 1097
inazuma friend ivankov 537
conney parent bulldog 1099
bonney friend luffy 1113
saturn enemy kuma ginny bonney 1098
dragon friend ivankov kuma 1096
sabo friend koala 804
hack friend koala 804

vegapunk creator shaka lilith edison pythagoras atlas york 1066
vegapunk creator ssnake shawk sbear sshark 1070
vegapunk creator sflamingo sgecko scrocodile 1105
hancock model ssnake 1070
mihawk model shawk 1070
kuma model sbear 1070
jinbe model sshark 1070
doflamingo model sflamingo 1105
moria model sgecko 1105
crocodile model scrocodile 1105
sentomaru friend vegapunk 1070
judge friend vegapunk caesarclown queen 1059
caesarclown friend vegapunk 1059
york enemy vegapunk 1078
emeth friend joyboy 1118

harald parent loki hajrudin 1152
estrid parent loki 1152
ida parent hajrudin 1152
ida adopt loki 1152
harald spouse estrid 1152
harald partner ida 1152
dorry friend brogy 116
saul friend luffy 1134
imu enemy lili joyboy 1115
imu enemy cobra 1085
imu enemy harald 1171
imu lord saturn mars warcury nusjuro jupeter 1086

hancock sibling sandersonia marigold 516
sandersonia sibling marigold 516
gloriosa friend hancock 517
marguerite friend luffy 517
roswald parent charloss shalria 499
charloss enemy hatchan camie luffy 500
caribou sibling coribou 600
kid friend killer 944
kid rival law luffy 498
law friend luffy 659
shanks enemy kid 1079
jango friend fullbody 171
mikita friend gem 125
wiper enemy ener 249
ganfall enemy ener 254
calgara ancestor wiper 286
calgara friend norland 291
norland ancestor cricket 227
pagaya parent conis 239
masira friend cricket shojo 227
`
export const LINKS: Link[] = rows.trim().split('\n').filter(Boolean).flatMap((l) => {
  const w = l.split(' '), ch = Number(w.pop()), [a, kind, ...to] = w
  return to.map((b): Link => [a, kind as Kind, b, ch])
})
