/** A pending close-up belongs to a destination, never to an old timer. */
export class NavigationIntent {
  constructor(){ this.destination=null; this.pending=null; }
  begin(id){ this.destination=id; this.pending=null; }
  request(){ if(!this.destination)return false;this.pending=this.destination;return true; }
  arrive(id){ if(this.destination!==id)return false;const inspect=this.pending===id;this.destination=null;this.pending=null;return inspect; }
  cancel(){ this.destination=null;this.pending=null; }
}
