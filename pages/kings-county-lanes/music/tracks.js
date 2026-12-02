/* The jukebox's records: what plays instead of the house beat.

   One line a track, for example:
     { title: "3.4 Beat", by: "Hess", files: ["music/34beat.ogg", "music/34beat.m4a"], bpm: 80, beat0: 0.012 },

     title   what the jukebox says is playing
     by      a second line
     files   the audio, in the order to try. Give an .ogg and an .m4a/.mp4 (AAC) of each track: the page asks the
             browser which it can play (Safari before 18.4 cannot play Ogg) and fetches that one.
             A file beside this one ("music/x.ogg") or a full https address.
     bpm     the tempo, so the string lights and the monitors keep its time
     beat0   seconds into the file where the first downbeat lands

   Leave the list empty and the page plays its own lo-fi beat, which is royalty-free by construction.
   Put only music you own or have leave to host here: the page serves whatever is listed. */
window.BK_TRACKS = [
];
