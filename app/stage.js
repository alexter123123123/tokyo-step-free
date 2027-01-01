// The stage: the day's line, walks and pins with leaders. It knows nothing about planning.
// Two grounds, one picture: a small drawing in SVG that is there at once (and stays if the street map can't load), then MapLibre takes over at the
// same camera, so nothing moves. Every setter writes to `v`; whichever ground is up draws from it.
import { kanji, tr } from "./langs.js";
import { addTiles, glyphs, style, BOUNDS } from "./basemap.js";
export const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
const LINE = "#cf3366", LINE_A = "#ff535f", PAPER = "#f8f7f3", INK = "#0f141e", SHUT = "#d01f17", FAINT = "#e79db5";
const SKY = {
  day: { land: "#f2f0ec", green: "#d0e5d0", water: "#b5cdeb", road: "#ffffff", roadEdge: "#dfdcd6", rail: "#c6c4c0", building: "#e6e3dd", text: "#3f434d", halo: "#f8f7f3", wet: "#1b3f7a", leaf: "#2c5535" },
  dusk: { land: "#f0ddd0", green: "#dccfae", water: "#b9a9c9", road: "#fbf0e8", roadEdge: "#dcc3b3", rail: "#c5ab9c", building: "#e5cdbe", text: "#4a3038", halo: "#f7e9df", wet: "#46305c", leaf: "#55481d" },
  night: { land: "#1f2635", green: "#203930", water: "#090f1d", road: "#39425a", roadEdge: "#1f2635", rail: "#4a546d", building: "#2a3245", text: "#dfe3ec", halo: "#151b28", wet: "#9db4d8", leaf: "#aacdb4" },
};
/** Water and parks of central Tokyo for the first drawing: OpenStreetMap through Protomaps (ODbL), simplified. Mercator degrees x 4000 from GX, GY. */
const GX = 139.55, GY = 38.447905, GK = 4000, WATER = "M1400 1478l-638 0 275 0-34 0-5-4-39-71-17-26-58 7-29 42-11-13-10-6-11 8-2 6-4-1-18-24 2-4 33-5 28 18 32-50 47-12-2-1 7-10 3 3-1-7-24-22 2-4-3 4-12-11 3 3-5 6-4-2-3 3-9-9 14-16-52-88 71 0 21 31 19-31 40 0-12 6-13 26-5 2-11 20-4 8 5 8 105-70 329 0zM1008 1293l26 18 20 25 75-50-48-90-59 39 8 11-8 4-7-11-42 28 4 6 1-2zM808 1192l-1 17-11 19-3 43 5-1 3 4 0 9-4 2 20 53 6 6 27 0 23-26 8 7-9 11-6 2 1 6 67 0-40 11-36-1-3 4-24 0-3 14 6 15-10 0-8-30-7-6-24 7-3 16 19 18-3 3-10-10-6 0 3-3-7-7-6 2 4-5-6-8 3-7-4-3 9-4 6 5 16-6 6-5 2-8-18-53-28 8 0-5 25-11 4-53-16 0-7 25-5 1 3-2 0-12 8-17 17 2 10-18 1-9zM742 1478l-153 0 21 0-1-13-7-8-8-5-36-8-46-29-9-14-12-34-16-60-16-22-21 2-13-2-25-16-7-9-15-8-69-57-1-3 10 0 39 33 12 15 31 22 40 19 20 1 7 7 12 16 33 98 9 12 34 19 7 7 32 5 15 10 9 12 0 9-23 1zM763 1248l3-2 0-12 8-17 17 2 10-18 1-9 4 0 0 17-10 19-3 43 5-1 3 4 0 9-4 2 9 25 0 19-19-47-30 11 1 19-7 1-3-22 37-13 3-8 3-48-16 0-7 25zM971 1235l-89 0-28-46-6-29-9-4-2-90-16 0-11-4 9-22 19 11-5 5 9-5 0-41-6-2 8-31 27 4 20 24 63-50 9 3 1 4 4-2-4 4 6 7-65 52 10 15 0 9-22 15-8-1-2 8 8 3 2-7 6-5 6 7 3 10-38 28 1 18 11 17 6-4 5 5 54 82 23-38-43-67 14-10 38 56 13-19-33-49 11-7 25 36 14-22-8-24 5-9-1-17 23-3-2-17 56-6 5-7 51-5-3 46-50 6 1 10 75-11-1 8-3 0-2 5-7 0 0-4-45 6 7 53 8-1 9-6 5 8-9 6 19 29 12-8 42-106 2-35 40 20 45 0 13 15-6 14 0 37 63 17 18-18 14 40 5 4 10-22 0-63 0 170-298 0-21-39-58 39-18 0 71-47-34-21-48 31-13 26zM1263 1071l7-7-1-7-16-9-11 3-10 12 13-13 5 5 0 3 4 0-2-1 6-6 11 10zM1225 1045l9 8-6 7 8-8-1-6-12-4-14-9-8 2-3 21 2-13zM1082 1040l3 24 17-2-1-15 30-3 1-11-33 4 5-15-13 1zM782 797l0-4 10-3-3-9 2-14 6 0-4 1 0 10 0 8 7 3-2 5zM830 790l-7-2-5-12-7 0 3-4 7 3 4 12 14 2 7 13-2 7-3-15-3 0 0-3zM824 825l1 4-4-1-2 9 3 2-3 7-5-2-1 4-10 3-18-14-6-16 5 4 3 9 5 1 12 12 10-5 4 2 2-4-11-5 7 2 4-11zM891 1005l63-50 9 3 1 3 3-1-3 3 6 8-66 52zM1085 504l-4-13 2-3 1 10 22 48 64 79 1 6-62-76zM833 784l-11-13-10-6-9-38-22 1-8-27-11-4 12 5 7 24 15-1 51 7 38 22 46 2 22 7 17-27 18-39 38-49 15-69-5-3 6 0 14-21-1-9-5-5-8-2-32 12-41-10-11-12-6-19 10-12-1-10 5 0 2 13-10 6-3 6 14 23 14 7 22 4 39-13 12 3 5 5 16-17-5-13-16-24 12 0 4 7 6 0-4 2 3 7 5-2-4 3 32 63 29 35 25 23 50 64 19 41 2 38-5 20-25 50-7 21-6 75 4 0 8-83 32-65 4-38-4-25-12-28-53-65-2-14 6-12 15-3 8-11 22-6-11-18 5-17 26 2-3-14-10-14 2-5 17-17-5-14 6 0 3 4 8 29 45 77 21 46 19 100 3 94 29-16 25 0 0-182-12-19-2-36-4-2 4 1 9-14 4-10 0-16-8-24-31-26-5 6 3-6-2-6 10 1 3 6 20 11 9 8 2 8 0 48-8 32 8 22 0 202-44 12-10 17-1 24 7 18-3 23 8 37-3 1-14 43 0 10 12 26 45 42 3-3 0 9 0-15 0 48-2-29-4 3-5-5 5-5-43-45-11-21-27 16-17 24-13-15 7-12 37-20 15-35 4-44-2-15-9-21 7-40 1-30-5-93-12-65-11-34-12-25-39-64-14-32-11 7-4 7 11 17-3 17-5 2-16-7-7 4 1 9 11 16-4 9-18 2-11 12-15 3-5 10 8 17 50 64 11 29 2 19-4 39-33 69-7 108 34 1 2-2 19 5 8-5 3 3-12 3-12-4-42 0-5 91-42 106 25-301 11-32-2-3 4-1-2-2 3 1 22-40 5-19 0-24-9-31-12-19-33-40-4 2 3-3-38-46-9-16-19-18-21-40-6 0-11 15-3 20-10 13-15 70-42 54-33 67 3 11 75-4-76 6-1-2 1 3 14 22 2 15 106-7-8-112-19-9-25 0 25 0 69 33 16-1-3-10 21-23-1-5-16-7-8-11 1-12 12-6 11 7-7-5-9 0-7 8 0 8 8 10 16 7 2 5-17 17-5 10 9 10 31 16 14 22 0 30-8 29 1-18-144 11 4 41-11 34 9-34-28 1-8 32 3 21-5-20-31-13-9 2-14-8 6 24-2 5 3-4 6 6 1-2 12 17-17 13-7 1-3-9 1-17-3-18-3-10-6 3-8 6-5 17-18 20 16 18-17-17-32 27 8 8-4 4-7-8-3 3 2 21-21-4 8-19-2-3 14-13-15 13-16-14 13 10 19-14-17-18 22 19-5 6 24-22 15-9 7-8 8-21 0-9-10-19 13-17-16-21-13 2-15-4-12-19-17-5-11-8zM927 874l4 5 6-5 11-22-19-12-13 17zM1077 701l6 112 104-8 3-9 0-31-13-21-11-7-24-12-19 0zM954 870l12 10 9-2 30 13 9-31-37-20-19 33 18-33-3-3 38 21 32-1-5-40-64 6-20 31zM872 795l14 20 13 2 14-2 6 5 4 11 26 19 20-40-16-28-1-17-21-8-46-2-39-23-42-4 9 37 21 17 9 0 13 9zM1113 955l-1-27-14 1 0-3 15-1 0-7 7-4 1 12-6 1 1 27zM1026 893l8-1 1 20 47-4 3 51-3 0-2-50-70 5 3 21 21-2-19 5 6 11-9-11-11 7 11-9-4-23 26-1-2-19-25 0zM902 963l-23 26-6-5zM902 963l-13-20 15 16 34-28 8-10 5 5-47 39zM954 955l-1-22 7-1 3 26zM768 1127l-4-6 10-6 10 1 0-41 8-20-16-9 7-23 21-11 0-3 3 1 17-9 2-5-5-2 1-3 6 2 9-21 13 5-11-3-4 4-8 23 10 4-1 3-10-5-22 51 7 5-1 3 11 4-6 20-2 52 24 1 2-2 2 17-9-9-2 3-5 0 0-3-12 0-6 64-11 19 0 7-6 0 1-13-14-1-7 14-4 0 8-18 17 2 10-18 4-59-12 3-9-25-10-3-8 6zM824 1001l-18 11 0 13 8 0 3-6zM778 1046l15 8 4-4 6 2 10-25-7 0-9 23 0-20-14-5zM808 1103l2-41-15-7-9 22 0 33 2 5 17-10-1-2zM797 1142l9-3 3-13-2-16-7 2-12 7zM785 1024l12 5 7-4 1-5-1-8zM915 1049l34 48 19-12 2 4-43 29-3-4 16-12-34-48zM964 1020l-27 18-7 8-5-5-10 6 0-9 6 0 58-39 1-5-7-11 6 1 8 10 29-24-41-48 3-3 41 49 10-9-7-11 9 11 25-22 0-5-22 1 46-7 1 4-14 1-36 29 4 5 81-11 11 0 0 4 4 2 21-1 1-4 6 3-1 10-7 9-9-4 12 8 2-5-1 5 11 7 0 8-25-22 0 6-7-6-31 4-1-15-13 2-4 4 6 51-4 0-3-26-14 1-3-30-38 5-6 4 3 20 10 10-4 0 0 3 5 1-2 9-4 1 1 15-6 0-2-22 7-4-8-1-3-30-3-1-26 21 1 16-2 3-6 5-6-9zM80 1083l0 21 8 10 23 7 15 10 16 4 22-1 29 13 18-4 26 12 12 11 42 10 12 6-19-24 12 11 7 13 26 18 35 32 3 3-6 0-17-12-35-28-1-5-14-10-42-3-14-5 23 5 4-2-18-7-32-22-27 4-14-8-22 0-67-18-5-9zM615 1034l28 30 20 29 39 19 34 29 6 10 17 3 34-11-35 12-14-1-9-13-33-28-40-19-20-29zM585 664l36 3 9 4 17-5 11 8 30 4 18 10 20-2 14 7 32 6 8 26 26 1-2 6 2 6-3-11-22 1-10-28-31-6-13-6-21 1-18-11-28-2-12-8-18 4-10-5zM782 797l0-4 10-3-3-9 2-14 6 0-4 1 0 10 0 8 7 3-2 5zM806 850l-8 0-13-13-6-16 5 4 3 9 5 1 8 11 6 0zM768 1127l-4-6 10-6 10 1 0-41 8-20-16-9 7-23 21-11 0-3 2 1 0 17-6 9-1 14-2-20-13-5-6 21 15 8 4-4 6 2 3-7 0 15-12-5-8 22 0 38 11-4 9-8 0 7-8 2-10 7 9 23 9-3 0-10 0 80-10 19 0 7-6 0 1-13-14-1-7 14-4 0 8-18 17 2 10-18 4-59-12 3-9-25-10-3-8 6zM797 1029l7-4 0-13-19 12zM1098 0l68 0 10 26 9 65 12 21 27 15 36 3 11 8 7 13-1 23-6 17-46 37-45 49 0 12 11 39 42 60 5 15-4 13-11 13-3 13 10 7 7 12 26 71-4 0-9-21-15 11 1 6 5 4-10 0-4-8 2-5 17-17-16-41-8-12-5-5-2-9 16-22 0-15-41-61-7-16-8-27 1-20 40-47 48-36 9-19 1-21-16-16-37-2-28-16-16-27-3-31-2-10-3-2 3-15-10-32zM805 297l30-35 0-11-73-93 75 92-1 12-18 23-34 41-11 7 4-8 8-7 2 1zM762 397l25 10 27-4 9 4 4 10-3 11-29 20 0 6 6 5 49 12 49 2 31-3 27 7 12 18-1 6-12 9 10 22-5 0-9-18 1-8 10-11-6-10-17-7-67 1-69-14-12-10 0-8 30-23-1-15-7-2-30 4-22-10zM839 428l-9-27-38-23-16-14-14-25 0-17 4 7 4 0-2 3 4 0-2 4 13 25 23 17 23 11 2-2-1 3 11 13 7 25 25 21 20 5 30-1 51-10 0-5 2 5 26-2 1-4 1 5 23 6 27 20 9 13 4-3-2 4 7 13 6 0-4 2 3 7 5-2-4 3 13 27-11 0-6-3-5 3 7-5-4-15-32-45-15-10-17-6-16-2-32 4-24 7-25 3-30-2-23-12zM1084 502l-3-11-2-54 32-148-1-11-22-11-10-16 4-32 9-18 1-35-9-24 0-10-30-26-10-17-5-17-11-7-16-59-9-6-109 0 117 0 18 64 12 9 4 16 10 16 31 27-1 10 10 24 0 12-2 25-9 17-4 31 11 16 20 10 3 13-33 147 4 61 16 34-3 0zM1280 332l-2-7 4-2 2-22 15-14 3-17-16-9-31 14-8-2 9 0 17-9 15-4 10 2 14 13-6 10-16 15-4 8 3 18 8 10 6 3-9 3-11-15zM1230 290l-8 5-35-26 6-3 26 23 7 0 8-12 0 6-5 7 6-6 2-9-2 11zM80 0l89 0 21 3 29 38 8 19 4-1-3 3 6 16 14 13 13-16 5-12-5 15-8 11 1 4 21 6 12 15 7 35-2 42 5 7 26 20 21 3 23 12-3-9 4 5 1-6 2 8 17 11 15 3 11-4 3 2-3-18 4-30 19-47-18 47-3 32 3 16 50-2 40 8 57-8 11 2 29 18-4-13 4 4 1-8-13-9-25-6-23 0 23-2 24 6 14 8 1 23 13 11 21 6 35 1 19 10 13 6 26-1 15 9 16 23 4 0-2 3 4 0-2 4 13 25 23 18 0 8-30-23-20-39-13-15-5-3-8 1 5 9-2 2-11-6 5-2-2-3-4 5-18-7-23-15-32 0-21-6-51-36-21-1-14 2-21 6-3 7-9-1 3-5-39-8-64 3-84-29-39-29-9-3 7-2 5-27-1-37-7-14-12-11-21-4-15-11-17-37-34-46zM89 26l13 3 19 20 8 24 9 12 71 42 16 14 10 13 8 22 5 5 28 8-6 2 5 7 76 50 66 28 57 7 24 6 8 0 9-7-2 5 19-2 17 11 16 25 10 7 16 5 17-9 18-17 13-4 53 4 44 17-3-4 2-2 10 7 10 24-9 30 1 12 34 15 25-1 0 4-22 2-40-17-4-12 4-12 8-20-8-16-9-7-43-17-45-5-16 2-34 28-8 1-22-10-18-27-16-11-40 2-28-7-50-5-52-19-1-4-54-33-4 6 3-6-21-13-26-23-19-2-7 8 4-8 9-2-6-5-7-24-22-22-75-45-8-10-17-12-19-1 18 0 16 10-7-23-14-16zM635 458l-8 1-9 8-6-6 6 5 9-9 10-1 9-8 16 5 0 12 8 2 1 4 13 10 2 8 11-1 9 4 6-8 5-1 6-3 9 4 12 0-12 1-9-4-10 3-5 8-22-2-4-11-12-7 0-5-8-1 0-12-14-5zM795 451l6 8 5 2 0 5-2-1-9-5-4-10 5-8 10-7 0 6-9 5z", PARKS = "M1045 1203l-23 14-6-6-7-8zM343 1222l77 62 12 3-20-4-39-29-34-27zM839 941l13-21 17 16-17 15zM1031 557l21 4 1-7-5 3-1-14 5 4-1-4-12-3 15 3 2 9-14 24 5-11-15-2zM1003 1197l30-17 4 6 12-11 17 11-44 31zM824 856l13 7-8 9-5 10-11-5zM1123 976l2 19-23 2-4-33 4-1 1 15zM1089 965l8-1 3 34-11 1-4-30zM961 1046l6 9-22 15-5-7zM1146 1076l0 5 7 0 7-7-6 88-12 8-19-29 9 12 8-14zM964 977l-57 47 7 9 4-5 0 9 3-1 57-37 1-5-8-9 5-5 3 3-6 1 7 10-1 5-64 39-10-15zM800 766l16 18-5 3 2 4-8 0-6 1-8-11 2-12zM826 851l-13-4 1-3 5 2 2-18 4 1 8-8 12 7-8 28zM1216 736l-12-31-36-46 2-2 20 25 21 28 7 20zM1209 1022l13 0 4-16 53 24 8 3-4 7-38 2-19-5zM1063 974l2 20-14 2-3-21zM1085 546l40 54 39 49-3 3-66-79-14-25zM892 662l-10 1 8 15-15-3-3-10 7-1 4 4-3-18 10 1zM788 805l-1-5 18-7 7 12-10 5-1 16-9 1-7-11-2 3 4-18-3 14 12 4 1 4 2-2-2-6-11-3zM884 668l7 12 0 10-11 3-4-4-4-24 7-1 4 4-3-13 0-5 13-2 18 11-4 6 5-5-17 27zM842 809l-4 11-7-3-1 6-6-1-9-23 5-8 18 0 5 11zM1199 1043l7-10 29 13-1 7-21-10-14 5zM1031 557l21 4 1-7-5 3-1-14 5 4-1-4-12-3 15 3 2 9-14 24 5-11-15-2zM617 806l12-12 30 8-1 15 3 6-5 7-17 0-21-16zM771 627l21 21-5 6-5-3-19-15 5-10zM322 1044l13-4 10 13-16 10zM426 1091l13 3 9-5 15 20-1 11-9 7-10-11-5 2-2-10-9 2-3-5 5-8-4 0zM304 1096l-46-6 5-18 11-3 7 0 3 6 14-3zM694 889l4 22-4 14-8 0-3-19-9-12 13 0zM275 1070l5 2 4 10-4 9-10 0-9-3zM273 1078l3-6 2 4-6 13 25 1 1-10-5 4 2 5-4 1-2-8-9 6 3-9 3 3 4-8 7-2 7 24-46-6 7-21 16 0 2 8-11-6-10 18 5 0-3-5 5-2 0 4zM678 1029l11 9-3 8 5 6-7 4-4-8-6 0-1 6-5-10 2-10zM596 863l-2 7 5 6-4 2 10-1-9-6 0-8 2 5 9 0 1 21-7 2 1-7-9 0 2-4-5 1-7-14-2-8 5 8 0-10zM587 855l14-18 12 9-3 11 3 3-5 0 5 2 1-15-4-5 4 3 2 15-7 28-2-6 1-10 2 6 3-8-6-2 5 0 1-5-14 4 6-11-10-2 0 5-5 1zM677 1057l-9-13 3-12 9-2 9 8-1 8-1 8zM567 897l-3-9 3-20 4 2 8-8 4 5 24 24zM1342 338l-10 7 0 7-10-8-30 1-8-3-4-9-6 0 5-2-6-41-11-14-13 0-11 5 2-9 16 2 29-13 16 6 6 12-23 20-3 25 13 18 28-9 5 2 24-10 7 2 2 9-5 1-1 5zM786 358l56 35 10 28-5 3-12-31-3-6-28-10 2-4-12-9-3 3zM777 372l54 32 2 6-3 0-4-7zM1032 462l24 25 19 34-8-3-20-33-19-18zM882 239l26 3-2 7-5 18-19 0zM882 267l18 1-6 20-13-7zM342 412l-12 1 2 9-9 8-11 1-10-8-1-19 5-9 34 0zM205 357l12 2 2-9 9 11-8 8-32-8 3-9 15 1zM416 226l1-4 109 9 7 18-24 3-34-7-57 0zM500 452l7 6 0 8 5 1 0 10-13-10-7 3-3 11-9-13 13-16z";
/** The names a visitor knows, at OpenStreetMap's label points; every other name waits until you zoom in. */
const KNOWN = [["Shinjuku", "新宿", 139.7036, 35.6938], ["Shibuya", "渋谷", 139.7016, 35.6585], ["Ginza", "銀座", 139.7647, 35.672], ["Ueno", "上野", 139.7754, 35.7106], ["Asakusa", "浅草", 139.7976, 35.7176], ["Ikebukuro", "池袋", 139.7084, 35.7358], ["Meguro", "目黒", 139.6985, 35.6408], ["Toyosu", "豊洲", 139.7931, 35.6501], ["Marunouchi", "丸の内", 139.7653, 35.6791], ["Ryogoku", "両国", 139.7935, 35.6937], ["Tsukiji", "築地", 139.7708, 35.6651], ["Akihabara", "秋葉原", 139.7731, 35.6984], ["Roppongi", "六本木", 139.7352, 35.6627], ["Harajuku", "原宿", 139.7052, 35.6702], ["Shinagawa", "品川", 139.7388, 35.6285], ["Nakano", "中野", 139.6629, 35.7086], ["Imperial Palace", "皇居", 139.7528, 35.6852], ["Tokyo Bay", "東京湾", 139.7735, 35.6385]];
const fc = (features) => ({ type: "FeatureCollection", features }), EMPTY = fc([]);
const line = (coordinates, properties = {}) => ({ type: "Feature", properties, geometry: { type: "LineString", coordinates } });
const point = (coordinates, properties = {}) => ({ type: "Feature", properties, geometry: { type: "Point", coordinates } });
function icon(size, f) { const c = document.createElement("canvas"); c.width = c.height = size; const g = c.getContext("2d"); g.lineCap = g.lineJoin = "round"; f(g); return g.getImageData(0, 0, size, size); }
const arrow = () => icon(28, (g) => { g.strokeStyle = PAPER; g.lineWidth = 4.5; g.beginPath(); g.moveTo(10, 7); g.lineTo(18, 14); g.lineTo(10, 21); g.stroke(); });
/** Runs f(0..1) over ms; returns a stop function. With reduced motion it jumps to the end. */
export function tween(ms, f, done = () => {}) {
  if (calm()) { f(1); done(); return () => {}; }
  let on = true, t0 = null; const step = (t) => { if (!on) return; t0 ??= t; const k = Math.min(1, (t - t0) / ms); f(k); k < 1 ? requestAnimationFrame(step) : done(); }; requestAnimationFrame(step); return () => { on = false; };
}
// Web Mercator in turns of the globe; the same camera as MapLibre's (512 px tiles)
const mx = (lon) => (lon + 180) / 360, my = (lat) => (1 - Math.log(Math.tan(Math.PI / 4 + lat * Math.PI / 360)) / Math.PI) / 2;
const lonOf = (x) => x * 360 - 180, latOf = (y) => Math.atan(Math.sinh(Math.PI * (1 - 2 * y))) * 180 / Math.PI;

/** pad() -> {top, bottom, left, right, free: {left, right, top, bottom}, blocks: [[x0, y0, x1, y1]]}: where the day may be drawn, where labels may stand, what they must miss. */
export function makeStage({ box, over, oedo, lang = "en", label = "", pad, onTap, onMove = () => {}, onGrab = () => {} }) {
  const simple = document.createElementNS("http://www.w3.org/2000/svg", "svg"); simple.id = "simple"; simple.setAttribute("aria-hidden", "true"); box.append(simple);
  const v = { day: [], other: [], walks: [], ghost: [], dots: [], stops: [], adding: false, share: 1, rest: null, sky: "day", avoid: null, targets: [] };
  const net = Object.values(oedo.track), holder = over.querySelector("#pins"), leads = over.querySelector("#leads");
  let map = null, cam = { x: mx(139.745), y: my(35.683), z: 11 }, pins = [], W = 0, H = 0, stopCam = () => {}, shown = null, cover = true, aim = null, lifted = 0;  // cover: the drawing is on the screen; aim: where its camera is going
  const size = () => { W = box.clientWidth; H = box.clientHeight; }; size();
  const scale = () => 512 * 2 ** cam.z;
  const project = (c) => (map ? map.project(c) : { x: (mx(c[0]) - cam.x) * scale() + W / 2, y: (my(c[1]) - cam.y) * scale() + H / 2 });

  // ---------- the first drawing ----------
  const px = (cs) => cs.map((c) => [(mx(c[0]) - cam.x) * scale() + W / 2, (my(c[1]) - cam.y) * scale() + H / 2]), d = (ps) => (ps.length > 1 ? `M${ps.map((p) => `${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join("L")}` : "");
  /** The line shifted to the left of travel, so that a way out and back on the same track are two lines, as on the street map. */
  const beside = (ps, off) => ps.map((p, i) => { const a = ps[Math.max(0, i - 1)], b = ps[Math.min(ps.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [p[0] + (b[1] - a[1]) / l * off, p[1] - (b[0] - a[0]) / l * off]; });
  const grow = (z0, a, z1, b) => a + (b - a) * Math.min(1, Math.max(0, (cam.z - z0) / (z1 - z0)));
  simple.innerHTML = `<g class="gnd"><path class="g" d="${PARKS}"/><path class="w" d="${WATER}"/></g><g class="top"></g>`;
  const gnd = simple.querySelector(".gnd"), topG = simple.querySelector(".top");
  function sketch() {
    if (!cover || !W) return; if (map) { const c = map.getCenter(); cam = { x: mx(c.lng), y: my(c.lat), z: map.getZoom() }; }
    const o = project([GX, GY]), s = (scale() / 360) / GK, yk = s; gnd.setAttribute("transform", `translate(${o.x.toFixed(2)} ${(((0.5 - GY / 360) - cam.y) * scale() + H / 2).toFixed(2)}) scale(${s.toFixed(5)} ${yk.toFixed(5)})`);
    const w = grow(11, 5.6, 14, 9), day = beside(px(v.day), grow(11, 3.1, 14, 5)), L = d(day), dash = v.share < 1 ? ` pathLength="1" stroke-dasharray="${v.share} 1"` : "";
    let h = `<path class="net" d="${net.map((c) => d(px(c))).join("")}"/>`;
    h += v.ghost.map((c) => { const p = d(px(c)); return `<path class="gh-c" d="${p}"/><path class="gh" d="${p}"/>`; }).join("");
    if (L) h += `<path class="dc" d="${L}" stroke-width="${w + 4.5}"${v.rest ? "" : dash}/>${v.rest && dash ? `<path class="dr" d="${L}" stroke-width="${w}"/>` : ""}<path class="dl" d="${L}" stroke-width="${w}"${dash}/>${v.share >= 1 ? v.other.map(([a, b]) => `<path class="dl" style="stroke:${LINE_A}" d="${d(day.slice(a, b + 1))}" stroke-width="${w}"/>`).join("") : ""}`;
    h += v.walks.map((x) => { const p = d(px(x.line)); return `<path class="wk-c" d="${p}"/><path class="wk ${x.sure}" d="${p}"/>${(x.hard ?? []).map((y) => `<path class="st${y.v}" d="${d(px(y.line))}"/>`).join("")}`; }).join("");
    h += dotted().map((x) => { const p = project(x.at); return `<circle class="${v.adding ? "dt add" : "dt"}" cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="${v.adding ? 8 : grow(11, 2.8, 14, 7)}"/>`; }).join("");
    h += v.stops.map((x) => { const p = project(x.at); return `<circle class="${x.ok ? "sp ok" : "sp"}" cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="${grow(11, 4.5, 14, 9)}"/>`; }).join("");
    topG.innerHTML = h;
  }
  // before the street map is there, a finger or a mouse can still move the drawing
  let grab = null; simple.addEventListener("pointerdown", (e) => { grab = { x: e.clientX, y: e.clientY, cx: cam.x, cy: cam.y, far: false }; simple.setPointerCapture(e.pointerId); });
  simple.addEventListener("pointermove", (e) => { if (!grab) return; const a = e.clientX - grab.x, b = e.clientY - grab.y; if (Math.hypot(a, b) > 6 && !grab.far) { grab.far = true; stopCam(); aim = null; onGrab(); } if (grab.far) { cam = { ...cam, x: grab.cx - a / scale(), y: grab.cy - b / scale() }; moved(); } });
  simple.addEventListener("pointerup", (e) => { const g = grab; grab = null; if (g?.far) settle(); else if (g) { const r = box.getBoundingClientRect(); tapAt(e.clientX - r.left, e.clientY - r.top); } });
  simple.addEventListener("pointercancel", () => { grab = null; });

  // ---------- places that stand on top of each other step aside while they can be added ----------
  let spread = null;
  function dotted() {
    if (!v.adding) return v.dots; if (spread) return spread;
    const q = v.dots.map((x) => { const p = project(x.at); return { ...x, x: p.x, y: p.y, from: x.at }; });
    for (let n = 0; n < 60; n++) { let hit = false; for (let i = 0; i < q.length; i++) for (let j = i + 1; j < q.length; j++) { const a = q[i], b = q[j]; let dx = b.x - a.x, dy = b.y - a.y, r = Math.hypot(dx, dy); if (r >= 25) continue; if (r < .5) { dx = 1; dy = j % 2 ? 1 : -1; r = 1.4; } const k = (25 - r) / 2 / r; a.x -= dx * k; a.y -= dy * k; b.x += dx * k; b.y += dy * k; hit = true; } if (!hit) break; }
    return (spread = q.map((x) => ({ ...x, at: unproject(x.x, x.y) })));
  }
  const unproject = (x, y) => { if (map) { const c = map.unproject([x, y]); return [c.lng, c.lat]; } return [lonOf(cam.x + (x - W / 2) / scale()), latOf(cam.y + (y - H / 2) / scale())]; };

  // ---------- pins with leaders ----------
  function setPins(list) {
    const keep = new Map(pins.map((p) => [p.key, p]));
    pins = list.map((p) => { const old = keep.get(p.key); keep.delete(p.key); const el = old?.el ?? document.createElement("button"); if (!old) { el.type = "button"; el.tabIndex = -1; holder.append(el); } el.className = `pin ${p.cls}`; if (old?.html !== p.html) el.innerHTML = p.html; if (p.name) el.setAttribute("aria-label", p.name); else el.removeAttribute("aria-label"); el.onclick = (e) => { e.stopPropagation(); onTap(p.key); }; return { ...p, el, d: old?.d }; });
    for (const p of keep.values()) p.el.remove();
    solve(); place(); names();
  }
  /** While the camera is close, places outside the picture have no label at its edge. */
  const off = (p) => { if (!v.near) return false; const a = project(p.at); return a.x < (v.left ?? 0) || a.y < 0 || a.x > W || a.y > H; };
  const DIR = [[1, 0], [-1, 0], [0, -1], [0, 1], [1, -.8], [-1, -.8], [1, .8], [-1, .8], [.62, -1], [-.62, -1], [.62, 1], [-.62, 1]];
  const hit = (a, b, m = 0) => Math.max(0, Math.min(a[2], b[2]) - Math.max(a[0], b[0]) + m) * Math.max(0, Math.min(a[3], b[3]) - Math.max(a[1], b[1]) + m);
  /** A leader that runs through another label. */
  const strike = (k, b) => { const cx = (k.b[0] + k.b[2]) / 2, cy = (k.b[1] + k.b[3]) / 2; let n = 0; for (const t of [0, .15, .3, .45, .6]) { const x = cx - k.d[0] * (1 - t), y = cy - k.d[1] * (1 - t); if (x > b[0] && x < b[2] && y > b[1] && y < b[3]) n++; } return n * 60; };
  /** Chooses the side for each label: no overlaps, inside the free part of the screen, close to its point, off the day's line. */
  function solve() {
    const f = pad(); v.left = Math.max(0, f.free.left - 8); const tags = pins.filter((p) => p.tag && !off(p)); if (!tags.length || !W) return;
    const L = (v.avoid ?? v.day), by = v.avoid ? 1 : 2, on = []; for (let i = 0; i < L.length; i += by) { const q = project(L[i]); on.push([q.x, q.y]); if (i) { const p = on.at(-2); on.splice(-1, 0, [(p[0] + q.x) / 2, (p[1] + q.y) / 2]); } }
    const cover = (b) => { let n = 0; for (const q of on) if (q[0] > b[0] - 5 && q[0] < b[2] + 5 && q[1] > b[1] - 5 && q[1] < b[3] + 5) n++; return n * (W < 1000 ? 16 : 6); };
    const hard = pins.map((p) => { const a = project(p.at); return [a.x - 16, a.y - 16, a.x + 16, a.y + 16]; }), blocks = f.blocks ?? [];
    const cand = tags.map((p) => { const a = project(p.at), w = p.el.offsetWidth, h = p.el.offsetHeight; return DIR.flatMap(([x, y]) => [26, 54, 88, 124].map((r) => {
      const slant = Math.abs(x) < 1 && x, cx = slant ? a.x + Math.sign(x) * (w / 2 - 14) : a.x + x * (r + w / 2), cy = a.y + y * (r + h / 2), b = [cx - w / 2, cy - h / 2, cx + w / 2, cy + h / 2];
      const out = Math.max(0, f.free.left - b[0]) + Math.max(0, b[2] - (W - f.free.right)) + Math.max(0, f.free.top - b[1]) + Math.max(0, b[3] - (H - f.free.bottom));
      return { b, d: [cx - a.x, cy - a.y], c: out * 130 + r * 1.3 + (y && x ? 6 : 0) + hard.reduce((s, q, i) => s + (pins[i] === p ? 0 : hit(b, q) * .12), 0) + blocks.reduce((s, q) => s + hit(b, q, 4) * 1.2, 0) + cover(b) }; })).sort((x, y) => x.c - y.c).slice(0, tags.length > 5 ? 8 : 24); });
    // Best first, with the clashes of every pair worked out once; a branch that can't win is left, and the search ends after a fixed number of steps, so a map with many labels never holds up the page.
    const pair = new Map(), clash = (i, a, j, b) => { const id = ((i * 32 + a) * 16 + j) * 32 + b; let n = pair.get(id); if (n == null) { const k = cand[i][a], q = cand[j][b]; n = hit(k.b, q.b, 6) * .5 + strike(k, q.b) + strike(q, k.b); pair.set(id, n); } return n; };
    const least = [0]; for (let i = cand.length - 1; i >= 0; i--) least.unshift(least[0] + cand[i][0].c); let best = null, steps = 0, pick = [];
    const go = (i, _, c) => {
      if (best && (c + least[i] >= best.c || steps > 6000)) return; if (i === cand.length) { best = { got: pick.map((a, k) => cand[k][a]), c }; return; } steps++;
      const next = cand[i].map((k, a) => { let n = c + k.c; for (let j = 0; j < i; j++) n += clash(i, a, j, pick[j]); return [n, a]; }).sort((x, y) => x[0] - y[0]); for (const [n, a] of next) { pick[i] = a; pick.length = i + 1; go(i + 1, _, n); pick.length = i; }
    };
    go(0, [], 0); tags.forEach((p, i) => { p.d = best.got[i].d; });
  }
  let ring = null;  // how sure the device is about where you are: { at, m }
  function place() {
    let s = ""; for (const p of pins) { const gone = off(p); p.el.style.visibility = gone ? "hidden" : ""; if (gone) continue; const a = project(p.at), q = p.d && p.tag ? p.d : [0, 0]; p.el.style.transform = `translate(-50%,-50%) translate(${(a.x + q[0]).toFixed(1)}px,${(a.y + q[1]).toFixed(1)}px)${p.turn == null ? "" : ` rotate(${p.turn.toFixed(0)}deg)`}`; if (p.tag) s += `<path d="M${a.x.toFixed(1)} ${a.y.toFixed(1)}l${q[0].toFixed(1)} ${q[1].toFixed(1)}"/><circle cx="${a.x.toFixed(1)}" cy="${a.y.toFixed(1)}" r="5"/>`; }
    if (ring?.m) { const a = project(ring.at), b = project([ring.at[0], ring.at[1] + ring.m / 110950]); s = `<circle class="doubt" cx="${a.x.toFixed(1)}" cy="${a.y.toFixed(1)}" r="${Math.abs(a.y - b.y).toFixed(1)}"/>${s}`; }
    leads.innerHTML = s;
  }
  /** Area names never peek out from behind a label: the covered ones are switched off. */
  function names() {
    if (!map) return; const f = pad().free, on = v.day.filter((_, i) => i % 3 === 0).map((c) => map.project(c));
    const free = KNOWN.filter(([en, ja, x, y]) => { const q = map.project([x, y]), w = (kanji(lang) ? ja.length * 9 : en.length * 5.6), b = [q.x - w, q.y - 10, q.x + w, q.y + 10]; return b[1] > f.top && b[3] < H - f.bottom && b[2] < W - 4 && !on.some((o) => o.x > b[0] - 4 && o.x < b[2] + 4 && o.y > b[1] - 4 && o.y < b[3] + 4) && !pins.some((p) => { const a = map.project(p.at), e = p.tag && p.d ? p.d : [0, 0], X = a.x + e[0], Y = a.y + e[1], w2 = p.el.offsetWidth / 2 + 3, h2 = p.el.offsetHeight / 2 + 3; return b[0] < X + w2 && b[2] > X - w2 && b[1] < Y + h2 && b[3] > Y - h2; }); });
    const key = free.map(([n]) => n).join(); if (key !== shown) { shown = key; map.getSource("known").setData(fc(free.map(([en, ja, x, y]) => point([x, y], { name: kanji(lang) ? ja : tr(en), wet: en === "Tokyo Bay" })))); }
  }
  const moved = () => { spread = null; sketch(); place(); onMove(); }, settle = () => { spread = null; if (v.adding) push("dots"); solve(); place(); names(); sketch(); };
  function tapAt(x, y) { const all = [...(v.adding ? dotted() : []), ...v.targets].filter((t) => t.key), near = all.map((t) => { const q = project(t.at); return { ...t, r: Math.hypot(q.x - x, q.y - y) }; }).filter((t) => t.r < 26).sort((a, b) => a.r - b.r)[0]; onTap(near ? near.key : null, unproject(x, y)); }

  // ---------- the camera, the same for both grounds ----------
  function view(pts, maxZoom) {
    const p = pad(), X = pts.map((c) => mx(c[0])), Y = pts.map((c) => my(c[1])), x0 = Math.min(...X), x1 = Math.max(...X), y0 = Math.min(...Y), y1 = Math.max(...Y), w = Math.max(60, W - p.left - p.right), h = Math.max(60, H - p.top - p.bottom);
    const z = Math.min(maxZoom, Math.log2(Math.min(w / Math.max(x1 - x0, 1e-9), h / Math.max(y1 - y0, 1e-9)) / 512)), s = 512 * 2 ** z;
    return { x: (x0 + x1) / 2 + ((W / 2) - (p.left + w / 2)) / s, y: (y0 + y1) / 2 + ((H / 2) - (p.top + h / 2)) / s, z };
  }
  /** A flight that never loses `dot()`: between two scales its place in the picture goes straight from where it is to where it will be. */
  function flight(a, to, dot) {
    const s = (z) => 512 * 2 ** z, p = pad(), hold = (n, lo, hi) => Math.min(Math.max(n, lo), Math.max(lo, hi));
    return (z) => { const k = hold((z - a.z) / (to.z - a.z), 0, 1), d = dot(), X = mx(d[0]), Y = my(d[1]), at = (from, end, lo, hi) => hold(from, lo, hi) * (1 - k) + end * k, x = at((X - a.x) * s(a.z) + W / 2, (X - to.x) * s(to.z) + W / 2, p.left, W - p.right), y = at((Y - a.y) * s(a.z) + H / 2, (Y - to.y) * s(to.z) + H / 2, p.top, H - p.bottom); return { x: X - (x - W / 2) / s(z), y: Y - (y - H / 2) / s(z) }; };
  }
  function goTo(to, { jump = false, ms = 1100, dot = null } = {}) {
    stopCam(); const still = jump || calm(); if (map) map.transformCameraUpdate = null;
    if (map) { const o = { center: [lonOf(to.x), latOf(to.y)], zoom: to.z }; if (still) { map.jumpTo(o); return; }
      const c = map.getCenter(), a = { x: mx(c.lng), y: my(c.lat), z: map.getZoom() }, way = dot && Math.abs(to.z - a.z) > .3 ? flight(a, to, dot) : null; if (way) { map.stop(); map.transformCameraUpdate = ({ zoom }) => { const q = way(zoom); return { zoom, center: map.getCenter().constructor.convert([lonOf(q.x), latOf(q.y)]) }; }; } map.easeTo({ ...o, duration: ms, essential: false }); return; }
    if (still) { aim = null; cam = to; moved(); settle(); return; } aim = to;
    const a = { ...cam }, way = dot && Math.abs(to.z - a.z) > .3 ? flight(a, to, dot) : null; stopCam = tween(ms * .6, (k) => { const e = 1 - (1 - k) ** 3; if (way) { const z = a.z + (to.z - a.z) * e; cam = { ...way(z), z }; moved(); return; } cam = { x: a.x + (to.x - a.x) * e, y: a.y + (to.y - a.y) * e, z: a.z + (to.z - a.z) * e }; moved(); }, () => { aim = null; settle(); });
  }
  /** A new line is on the screen at once: the drawing shows it over the street map until the map has its own copy (that takes the map's worker a moment). */
  function lift() {
    const n = ++lifted; if (!cover) { cover = true; simple.classList.replace("gone", "over"); } sketch();
    const down = () => { if (n !== lifted || !cover) return; cover = false; simple.classList.replace("over", "gone"); }; map.once("idle", down); setTimeout(() => { if (map.isSourceLoaded("day")) down(); }, 3000);
  }


  // ---------- both grounds draw from v ----------
  const RAMP = (k, c, rest) => (k >= 1 ? ["step", ["line-progress"], c, 1, c] : k <= 0 ? ["step", ["line-progress"], rest, 1, rest] : ["step", ["line-progress"], c, k, rest]), CLEAR = "rgba(0,0,0,0)";
  /** The same with the parts on the other line in its own colour. */
  const TWO = (k, rest) => {
    if (!v.other.length || k <= 0) return RAMP(k, LINE, rest); const L = [0]; for (let i = 1; i < v.day.length; i++) L.push(L[i - 1] + Math.hypot(mx(v.day[i][0]) - mx(v.day[i - 1][0]), my(v.day[i][1]) - my(v.day[i - 1][1])));
    const cut = v.other.map(([a, b]) => [L[a] / L.at(-1), L[b] / L.at(-1)]), at = [...new Set([0, ...cut.flat(), Math.min(1, k)])].filter((x) => x <= k && x < 1).sort((a, b) => a - b), of = (x) => (x >= k ? rest : cut.some(([a, b]) => x >= a && x < b) ? LINE_A : LINE); return ["step", ["line-progress"], of(0), ...at.slice(1).flatMap((x) => [x, of(x)]), ...(at.length < 2 ? [1, of(0)] : [])];
  };
  const set = (id, data) => map.getSource(id).setData(data), P = (l, k, x) => map.setPaintProperty(l, k, x);
  const PUSH = {
    day() { set("day", v.day.length > 1 ? line(v.day) : EMPTY); }, walks() { set("walks", fc(v.walks.map((w) => line(w.line, { sure: w.sure, name: w.name ?? "" })))); set("steep", fc(v.walks.flatMap((w) => (w.hard ?? []).map((x) => line(x.line, { v: x.v }))))); }, ghost() { set("ghost", fc(v.ghost.map((c) => line(c)))); },
    share() { P("day", "line-gradient", TWO(v.share, v.rest ? FAINT : CLEAR)); P("day-c", "line-gradient", RAMP(v.share, PAPER, v.rest ? PAPER : CLEAR)); P("way", "icon-opacity", v.share >= 1 || v.rest ? 1 : 0); },
    stops() { set("stops", fc(v.stops.map((x) => point(x.at, { ok: x.ok })))); P("stops", "circle-radius", ["interpolate", ["linear"], ["zoom"], 11, 4.5, 14, 9]); P("stops", "circle-color", ["case", ["get", "ok"], "#1f40be", PAPER]); P("stops", "circle-stroke-color", ["case", ["get", "ok"], PAPER, LINE]); P("stops", "circle-stroke-width", 2); },
    dots() { set("dots", fc(dotted().map((x) => point(x.at, { name: x.name })))); const a = v.adding; P("dots", "circle-radius", a ? 8 : ["interpolate", ["linear"], ["zoom"], 11, 2.6, 14, 8]); P("dots", "circle-color", a ? PAPER : ["step", ["zoom"], INK, 12.8, PAPER]); P("dots", "circle-stroke-color", a ? INK : ["step", ["zoom"], PAPER, 12.8, INK]); P("dots", "circle-stroke-width", a ? 2.5 : ["step", ["zoom"], 1.5, 12.8, 2]); },
    sky() { const c = SKY[v.sky]; for (const [l, k, x] of [["land", "background-color", c.land], ["green", "fill-color", c.green], ["water", "fill-color", c.water], ["buildings", "fill-color", c.building], ["minor", "line-color", c.road], ["major", "line-color", c.road], ["major-edge", "line-color", c.roadEdge], ["rail", "line-color", c.rail]]) P(l, k, x);
      const t = (l, a, b) => { P(l, "text-color", a); P(l, "text-halo-color", b); }; t("water-name", c.wet, c.water); t("park-name", c.leaf, c.halo); for (const l of ["area", "hood", "dot-names", "walk-t"]) t(l, c.text, c.halo); t("known", ["case", ["get", "wet"], c.wet, c.text], ["case", ["get", "wet"], c.water, c.halo]); P("known", "text-halo-width", 2); },
  };
  const push = (...ids) => { if (map) ids.forEach((i) => PUSH[i]()); if (cover) sketch(); };

  /** Loads the street map and puts it under the same picture. Resolves true, or false when it can't (the drawing then stays). */
  const lib = `${document.documentElement.dataset.a ?? "/"}vendor/maplibre-gl`;
  async function upgrade() {
    const ml = window.maplibregl ?? await new Promise((ok, no) => { const s = document.createElement("script"); s.src = `${lib}.js`; s.onload = () => ok(window.maplibregl); s.onerror = no; document.head.append(s); document.head.append(Object.assign(document.createElement("link"), { rel: "stylesheet", href: `${lib}.css` })); });
    addTiles(ml); const base = style({ lang, c: SKY.day }); base.transition = { duration: 700, delay: 0 }; base.sources.t.attribution = "";
    for (const l of base.layers) if (l.id === "water-name") { l.minzoom = 13.8; if (!kanji(lang)) l.filter = ["has", "name:en"]; } else if (l.id === "area") Object.assign(l, { minzoom: 13.2, layout: { ...l.layout, "text-size": ["interpolate", ["linear"], ["zoom"], 10, 11.5, 12, 13.5, 14, 16], "text-padding": 8, "text-transform": "uppercase", "text-letter-spacing": .1 } });
    const under = document.createElement("div"); under.className = "gl"; box.prepend(under);
    const m = new ml.Map({ container: under, style: base, transformRequest: glyphs, center: [lonOf(cam.x), latOf(cam.y)], zoom: cam.z, maxBounds: [BOUNDS[0] - .3, BOUNDS[1] - .5, BOUNDS[2] + .3, BOUNDS[3] + .3], minZoom: 9.5, maxZoom: 18.5, attributionControl: false, dragRotate: false, pitchWithRotate: false, fadeDuration: calm() ? 0 : 250 });
    m.touchZoomRotate.disableRotation(); m.keyboard.disableRotation(); m.getCanvas().setAttribute("aria-label", label);
    await new Promise((ok, no) => { m.once("load", ok); m.once("webglcontextcreationerror", no); setTimeout(no, 25e3); });
    m.addImage("arrow", arrow(), { pixelRatio: 2 });
    const src = (id, extra = {}) => m.addSource(id, { type: "geojson", data: EMPTY, ...extra }), add = (o, before) => m.addLayer(o, before);
    m.addSource("net", { type: "geojson", data: fc(net.map((c) => line(c))) }); src("ghost"); src("day", { lineMetrics: true, tolerance: .1 }); src("walks"); src("steep"); src("dots"); src("stops"); src("known");
    const w = (a, b, c) => ["interpolate", ["exponential", 1.5], ["zoom"], 11, a, 14, b, 17, c], round = { "line-cap": "round", "line-join": "round" }, low = "water-name", off = w(-3.1, -5, -8), T0 = { "text-color": SKY.day.text, "text-halo-color": SKY.day.halo, "text-halo-width": 2 }, font = ["Noto Sans Medium"];
    add({ id: "net", type: "line", source: "net", layout: round, paint: { "line-color": LINE, "line-opacity": .34, "line-width": w(2, 3, 5) } }, low);
    add({ id: "ghost-c", type: "line", source: "ghost", layout: round, paint: { "line-color": PAPER, "line-width": w(6, 8, 10), "line-opacity": .7 } });
    add({ id: "ghost", type: "line", source: "ghost", layout: { "line-join": "round" }, paint: { "line-color": INK, "line-width": w(2.4, 3, 4), "line-dasharray": [2, 1.6], "line-opacity": .85 } });
    add({ id: "day-c", type: "line", source: "day", layout: round, paint: { "line-width": w(9.5, 14, 21), "line-offset": off } });
    add({ id: "day", type: "line", source: "day", layout: round, paint: { "line-width": w(5.6, 9, 14), "line-offset": off } });
    add({ id: "way", type: "symbol", source: "day", layout: { "symbol-placement": "line", "symbol-spacing": 120, "icon-image": "arrow", "icon-size": w(.72, 1.1, 1.6), "icon-offset": [0, -4.4], "icon-allow-overlap": true, "icon-ignore-placement": true, "icon-padding": 0 }, paint: { "icon-opacity": 1 } });
    add({ id: "known", type: "symbol", source: "known", maxzoom: 13.2, layout: { "text-field": ["get", "name"], "text-font": font, "text-size": ["interpolate", ["linear"], ["zoom"], 10, 12, 13, 15], "text-transform": "uppercase", "text-letter-spacing": .1, "text-max-width": 7 }, paint: {} }, "day-c");
    add({ id: "walks-c", type: "line", source: "walks", layout: round, paint: { "line-color": PAPER, "line-width": w(4, 9, 13) } });
    add({ id: "walks", type: "line", source: "walks", filter: ["!", ["in", ["get", "sure"], ["literal", ["none", "conflict"]]]], layout: round, paint: { "line-color": INK, "line-width": w(2, 4.5, 6.5), "line-dasharray": [.1, 1.9] } });
    add({ id: "walks-n", type: "line", source: "walks", filter: ["in", ["get", "sure"], ["literal", ["none", "conflict"]]], paint: { "line-color": INK, "line-width": w(1.6, 3, 4), "line-dasharray": [3, 2.4] } });
    // steep parts: bars across the walk, wider apart over 5%, close together and red over 8%
    add({ id: "steep-c", type: "line", source: "steep", minzoom: 12.5, paint: { "line-color": PAPER, "line-width": w(6, 17, 24) } });
    add({ id: "steep5", type: "line", source: "steep", minzoom: 12.5, filter: ["==", ["get", "v"], 5], paint: { "line-color": INK, "line-width": w(4, 13, 19), "line-dasharray": [.22, .3] } });
    add({ id: "steep8", type: "line", source: "steep", minzoom: 12.5, filter: ["==", ["get", "v"], 8], paint: { "line-color": SHUT, "line-width": w(4, 13, 19), "line-dasharray": [.22, .12] } });
    add({ id: "walk-t", type: "symbol", source: "walks", minzoom: 13, filter: ["!=", ["get", "name"], ""], layout: { "symbol-placement": "line-center", "text-field": ["get", "name"], "text-font": font, "text-size": 15, "text-offset": [0, 1.1], "text-allow-overlap": true, "text-ignore-placement": true }, paint: T0 });
    add({ id: "stops", type: "circle", source: "stops", paint: {} });
    add({ id: "dots", type: "circle", source: "dots", paint: {} });
    add({ id: "dot-names", type: "symbol", source: "dots", minzoom: 12.6, layout: { "text-field": ["get", "name"], "text-font": font, "text-size": 15, "text-offset": [0, .9], "text-anchor": "top", "text-max-width": 9 }, paint: T0 });
    m.jumpTo({ center: [lonOf(cam.x), latOf(cam.y)], zoom: cam.z }); map = m; api.map = m; stopCam(); simple.classList.add("under"); if (aim) goTo(aim, { ms: 500 }); aim = null; push(...Object.keys(PUSH)); place(); names();
    // Without a trip yet: a line of every kind is drawn once under the cover, so the graphics chip has its programs ready when the real one comes.
    const blank = v.day.length < 2; if (blank) { const c = m.getCenter(), l = [[c.lng - .01, c.lat], [c.lng + .01, c.lat + .01]]; set("day", line(l)); set("walks", fc([line(l, { sure: "", name: "" }), line(l, { sure: "none", name: "" })])); set("steep", fc([line(l, { v: 5 }), line(l, { v: 8 })])); }
    m.on("movestart", (e) => { if (e.originalEvent) { m.transformCameraUpdate = null; onGrab(); } }); m.on("move", moved); if (v.held) api.hold(true); m.on("moveend", () => { m.transformCameraUpdate = null; settle(); }); m.on("click", (e) => tapAt(e.point.x, e.point.y));
    await new Promise((ok) => { m.once("idle", ok); setTimeout(ok, 6000); }); if (blank && v.day.length < 2) { push("day", "walks"); await new Promise((ok) => { m.once("idle", ok); setTimeout(ok, 1500); }); } if (blank && v.day.length > 1) push("day", "walks"); cover = false; simple.classList.replace("under", "gone"); names(); return true;
  }

  const api = {
    map: null, project,
    /** Fetches the map's program and the middle of the city without running anything, while the questions are answered. */
    ahead() { if (map || api.asked) return; api.asked = true; for (const f of [`${lib}.js`, ...["11/1818/806", "11/1819/806", "11/1818/805", "11/1819/805"].map((x) => `/tiles/${x}.bin`)]) document.head.append(Object.assign(document.createElement("link"), f.endsWith(".js") ? { rel: "prefetch", href: f } : { rel: "prefetch", as: "fetch", crossOrigin: "anonymous", href: f })); },
    setLang(l, name) {
      lang = l; label = name; shown = null; if (!map) return; map.getCanvas().setAttribute("aria-label", name);
      for (const x of style({ lang }).layers) if (x.layout?.["text-field"] && map.getLayer(x.id)) map.setLayoutProperty(x.id, "text-field", x.layout["text-field"]); map.setFilter("water-name", !kanji(lang) ? ["has", "name:en"] : ["has", "name"]); names();
    }, upgrade: () => upgrade().catch(() => { box.querySelector(".gl")?.remove(); return false; }), setPins, solve() { solve(); place(); }, sure(r) { ring = r; place(); },
    paint(sky) { if (sky === v.sky) return; v.sky = sky; box.dataset.sky = sky; push("sky"); },
    /** Shows the line up to a share of its length; with `rest` the part still ahead stays pale. */
    upTo(k, rest = false) { v.share = k; v.rest = rest; push("share"); },
    /** Stations while nothing is planned: solid where we have the steps, an outline where we only have the operator's list. */
    stops(l) { v.stops = l; push("stops"); },
    dots(l, adding = false) { v.dots = l; v.adding = adding; spread = null; push("dots"); },
    targets(l) { v.targets = l; }, avoid(l) { v.avoid = l; },
    /** The day's line and its street walks. `ghost` = the parts of the old line that the new one no longer uses. */
    day(coords, walks, ghost, other = []) {
      v.other = other;
      v.day = coords; v.walks = walks; v.ghost = ghost ?? []; v.rest = null; v.share = 1; push("day", "walks", "ghost", "share"); if (map && !simple.classList.contains("under")) lift();
    },
    walks(l) { v.walks = l; push("walks"); }, ghost(on) { if (map) for (const l of ["ghost", "ghost-c"]) map.setLayoutProperty(l, "visibility", on ? "visible" : "none"); },
    fit(pts, o = {}) { size(); goTo(view(pts, o.maxZoom ?? 16.6), o); },
    /** Whether these points already stand well on the screen: all of them in the free part, and far enough apart to see something move. */
    comfy(pts) { const p = pad(), q = pts.map(project), x = q.map((c) => c.x), y = q.map((c) => c.y), x0 = Math.min(...x), x1 = Math.max(...x), y0 = Math.min(...y), y1 = Math.max(...y); return x0 >= p.left - 8 && x1 <= W - p.right + 8 && y0 >= p.top - 8 && y1 <= H - p.bottom + 8 && Math.max((x1 - x0) / (W - p.left - p.right), (y1 - y0) / (H - p.top - p.bottom)) > .5; },
    near(on) { if (!!v.near === on) return; v.near = on; solve(); place(); },
    /** The map lets go of the fingers, so that they reach the page. */
    hold(on) { v.held = on; if (!map) return; for (const h of ["dragPan", "touchZoomRotate", "doubleClickZoom", "touchPitch"]) map[h][on ? "disable" : "enable"](); if (!on) map.touchZoomRotate.disableRotation(); },
    zoom(k) { if (map) map.transformCameraUpdate = null; if (map) map.easeTo({ zoom: map.getZoom() + k, duration: calm() ? 0 : 300 }); else goTo({ ...cam, z: Math.min(16, Math.max(9.5, cam.z + k)) }, { ms: 400 }); },
    resize() { size(); map?.resize(); spread = null; sketch(); settle(); },
    /** The drawing again, at this box and these points, for paper: a printed WebGL canvas is often blank. */
    forPrint(pts, w, h) { const keep = { map, cam, W, H, cover }; map = null; cover = true; W = w; H = h; const s = Math.min((w - 60) / (Math.max(...pts.map((c) => mx(c[0]))) - Math.min(...pts.map((c) => mx(c[0])))), (h - 60) / (Math.max(...pts.map((c) => my(c[1]))) - Math.min(...pts.map((c) => my(c[1]))))); const X = pts.map((c) => mx(c[0])), Y = pts.map((c) => my(c[1])); cam = { x: (Math.min(...X) + Math.max(...X)) / 2, y: (Math.min(...Y) + Math.max(...Y)) / 2, z: Math.log2(s / 512) }; sketch(); const svg = simple.cloneNode(true); svg.setAttribute("viewBox", `0 0 ${w} ${h}`); svg.classList.remove("gone", "over", "under"); svg.insertAdjacentHTML("beforeend", pins.filter((p) => p.mark).map((p) => { const q = project(p.at); return `<rect class="pk" x="${q.x - 13}" y="${q.y - 13}" width="26" height="26"/><text class="pt" x="${q.x}" y="${q.y + 7}">${p.mark}</text>`; }).join("")); ({ map, cam, W, H, cover } = keep); if (!map) sketch(); return svg; },
  };
  return api;
}
