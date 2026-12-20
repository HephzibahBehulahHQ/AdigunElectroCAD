// A hidden or superseded document can never consume an asynchronous verification.
export class ForegroundWorkspace<T> {
  private pending:T|null=null;
  private generation=0;
  private visible=true;
  hide(snapshot:T|null=null){this.visible=false;this.generation++;if(this.pending===null&&snapshot!==null)this.pending=snapshot;}
  show(){this.visible=true;const generation=++this.generation,snapshot=this.pending;if(snapshot===null)return null;return{snapshot,isCurrent:()=>this.visible&&generation===this.generation&&this.pending===snapshot};}
  discard(snapshot:T){if(this.pending===snapshot){this.pending=null;this.generation++;}}
}
