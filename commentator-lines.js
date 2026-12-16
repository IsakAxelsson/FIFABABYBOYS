/* Egna kommentarer. Lägg till rader mellan hakparenteserna, t.ex.  'Texten här.',
   {n} byts mot spelarens namn. Varje rad används högst en gång per spelkväll
   tills alla passande rader är slut. Tomma listor är helt okej. */
window.BB_OWN_LINES={
 goal:[],            // vanligt mål
 assist:[],          // assist
 firstOfEvening:[],  // spelarens första mål för kvällen
 hattrick:[],        // spelarens tredje mål i matchen
 takesLead:[],       // målet ger ensam ledning i kvällens poängliga
 // Rader för en viss spelare:
 players:{Isak:{goal:[],assist:[]},Jonatan:{goal:[],assist:[]},August:{goal:[],assist:[]}}
};
