// Narrow, round-ended pictograms inspired by the adhesive seals at rural stations.
const lines={
 sun:'M12 2v2m0 16v2M2 12h2m16 0h2M4.9 4.9l1.55 1.55M17.55 17.55l1.55 1.55M4.9 19.1l1.55-1.55M17.55 6.45l1.55-1.55M17 12a5 5 0 1 0-10 0a5 5 0 1 0 10 0',
 dusk:'M2 15h20M5 18h10m1.8 0H19m-9 3h4M6 15a6 6 0 0 1 12 0M12 3v2M4 7l1.5 1.5M20 7l-1.5 1.5',
 night:'M20.9 14.5A9 9 0 0 1 9.5 3.1a9.2 9.2 0 1 0 11.4 11.4ZM17 3v6m-3-3h6',
 rain:'M6 14a4 4 0 1 1 1.1-7.8A5.2 5.2 0 0 1 17 8a3.3 3.3 0 1 1 1.1 6.4M8 17l-1 2m6-5-2 6m6-3-1 2',
 wave:'M3 10v5M7.5 6v12M12 3v18M16.5 7v10M21 9v6',
 quiet:'M4 10h3l5-4v12l-5-4H4zM16 10q2 2 0 4m3-6q4 4 0 8',
 off:'M3 10h4l5-4v12l-5-4H3zM16 10l5 5m0-5-5 5',
 camera:'M8 6l1.4-2h5.2L16 6h3.5A2.5 2.5 0 0 1 22 8.5v9a2.5 2.5 0 0 1-2.5 2.5h-15A2.5 2.5 0 0 1 2 17.5v-9A2.5 2.5 0 0 1 4.5 6zM16 13a4 4 0 1 0-8 0 4 4 0 1 0 8 0m2-4h1',
 settings:'M3 6h8m4 0h6M3 12h3m4 0h11M3 18h11m4 0h3M15 6a2 2 0 1 0-4 0a2 2 0 0 0 4 0ZM10 12a2 2 0 1 0-4 0a2 2 0 0 0 4 0ZM18 18a2 2 0 1 0-4 0a2 2 0 0 0 4 0Z',
 map:'M2.5 6l6-3.3 7 3.3 6-3.3V18l-6 3.3-7-3.3-6 3.3zM8.5 3v15m7-12v15',
 stamp:'M5 16c1-3 5-2 5-6 0-2-1.3-2.5-1.3-4.4a3.3 3.3 0 0 1 6.6 0c0 1.9-1.3 2.4-1.3 4.4 0 4 4 3 5 6zM4 16h16v3H4zM6 22h12',
 next:'M8 5l7 7-7 7',
 x:'M5.7 5.7l12.6 12.6m0-12.6L5.7 18.3',
 check:'M4.5 12L10 17.5 20 6',
 up:'M5 15l7-7 7 7',
 down:'M5 9l7 7 7-7',
 run:'M4 7h9m-7 5h10M3 17h9M15 4l6 8-6 8',
 eye:'M2 12q10-15 20 0-10 15-20 0ZM15.3 12a3.3 3.3 0 1 0-6.6 0 3.3 3.3 0 1 0 6.6 0',
 full:'M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6',
 flower:'M12 9C7 1 17 1 12 9M15 11C22 4 24 14 15 11M14 15C22 19 13 25 14 15M10 15C11 25 2 19 10 15M9 11C0 14 2 4 9 11M14 12.5a2 2 0 1 0-4 0a2 2 0 0 0 4 0',
 stone:'M5 5l9-3 7 7-3 10-9 3-6-7zM5 5l5 3 5-1 6 2M3 15l5-2 2-5m-2 5 4 5 6 1m-6-1-3 4m3-4 5-6-2-5',
 tunnel:'M3 19v-8a9 9 0 1 1 18 0v8m-15 0v-8a6 6 0 1 1 12 0v8m-7-5-3 7m5-7 3 7m-7-3h6M3 14h3m12 0h3',
 tree:'M4 14q-4-2 .8-6Q4 4 8 5q2-6 6-1 6-1 5 5 5 4-1 6l-6 1-8-2M12 21V9m0 5-4-4m4 3 4-4m-7 12h6',
 bell:'M12 2v3m-7 8C4 3 20 3 19 13Q12 16 5 13ZM12 14v3l4 2-2 3-4-2 2-3M8 10h.1m6-2-.5 3m-1-2 3 1',
 melon:'M21 11A9 9 0 1 1 3 11a9 9 0 0 1 18 0ZM3 11l17-5m-1 6-14 4M8 8l1 1m4-3v1m-2 6v1m5-3v1m-3 4 .5 2M2 20q1-5 6 0t6 0 7 0',
 soda:'M10 2h4v5q0 2 2 4v9q0 2-2 2h-4q-2 0-2-2v-9q2-2 2-4V2M9 4h6M8 13h8m-8 5h8m-4-8h.1',
 train:'M6 17V5q0-3 3-3h6q3 0 3 3v12zM8 17l-4 5m12-5 4 5m-13-2h10M6 7h12M6 12h12m-6-5v5m-3 2.5h.01m6 0h.01M10 5h4',
 whale:'M2 10q1 2 5 1c3-4 6-6 10-5 6 2 7 9 0 10l-6 1q-2 3-6 3l3-4-5-3-2 1m10-3q1 3 7 3m-2-4h.1M4 7l1-2m14 15 1 1',
 tower:'M6 20h12M9 10 7 20h10l-2-10M6 10h12M9 10V6l3-3 3 3v4M3 5l3 1m12 0 3-1M9 14l6-1M8 18l8-2M2 21l2-1m16 0 2 1',
 fish:'M4 5Q13 1 19 8c4 4 2 10-3 9-4-1-5-4-5-7-1-4-4-2-7-5m8 8-6 5q6 0 8-3M8 4l-2-2m11 10h.1M4 5V2m0 3L2 7m18 13h.1M8 21h.1',
 spark:'M12 6V2m0 20v-8m-8 0 4-2m8 0 4 2M4 5l4 3m8 0 4-3M6 3l2 2m9-1 1-1M3 9l3 1m13 0 2-1M6 18l3-3m6 0 3 3m-6-9 .6 1.9 1.9.5-1.9.6-.6 2-.6-2-1.9-.6 1.9-.5z',
 firefly:'M10 12Q2-2 2 8q2 5 8 4ZM14 12Q22-2 22 8q-2 5-8 4ZM9 14q0-8 3-7t3 7q0 5-3 5t-3-5ZM9 13h6M12 4V2m-7 14-2 2m16-2 2 2m-9 3v1',
 torii:'M2 4q10 2 20 0M3 7h18M4 11h16M8 7 6 21M16 7l2 14M12 7v4M4 20h4m8 0h4',
 boat:'M3 17h18l-3 4H6zM11 15V3l-7 12zm3 0V6l6 9z',
 shell:'M12 21Q2 15 3 8c.5-6 6-6 9-4 3-2 8-1 9 4Q22 15 12 21ZM5 6l7 15V4m0 17 7-15',
 dial:'M2 20V11a10 10 0 0 1 20 0v9M5 20v-9a7 7 0 0 1 14 0v9M16 12a4 4 0 1 0-8 0 4 4 0 1 0 8 0M10 12h4m-2-2v4'
};
lines.jump='M4 20h16M12 16V4m-6 6 6-6 6 6';
lines.run='M3 6l6 6-6 6m8-12 6 6-6 6m8-10 3 4-3 4';
lines.tune='M8 17V6l12-3v12M8 9l12-3M8 17a3 2.6 0 1 1-6 0 3 2.6 0 0 1 6 0M20 15a3 2.6 0 1 1-6 0 3 2.6 0 0 1 6 0';
lines.cicada='M9 7q-3-5 0-5 3 1 3 3 0-2 3-3 3 0 0 5M8 7h8l1 4-5 9-5-9zM8 7q-6 3-4 13 3 1 6-5M16 7q6 3 4 13-3 1-6-5M8 11h8M10 15h4';
lines.plankton='M2 16q3-3 6 0t6 0 7 0M4 20q3-2 6 0t6 0m-4-8 1.4-4.2L17 6.5l-3.6-1.2L12 2l-1.3 3.3L7 6.5l3.7 1.3ZM4 10v3m-1.5-1.5h3M19 9v3m-1.5-1.5h3';
lines.lens='M5 11l12-7 4 7-13 5zm5-3 3 6M7 15l-4 2-1-3 4-2m6 3-3 7m4-7 4 7';
lines.soar='M2 11 22 3l-8 19-3.5-8zM11 14 22 3';
export const symbols={bench:'train',roll:'whale',disc:'dial',bloom:'flower',tunnel:'tunnel',forest:'tree',ruin:'dial',garden:'bell',shore:'shell',station:'train',pier:'spark',glade:'firefly',isle:'train',beacon:'tower',torii:'torii',cabin:'train',dive:'whale',flight:'whale',sail:'boat',petal:'flower',amber:'stone',melon:'melon',ticket:'train',song:'whale',goldfish:'fish',light:'spark',shrine:'torii',rain:'rain'};
export const icon=n=>'<svg fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+(lines[n]||lines[symbols[n]]||lines.spark)+'"/></svg>';
