// Same outdoor A* as walkingGrid. Preserve the direction and tie order,
// Float32 cost writes, Float64 heap keys and private-corner restrictions.
// A generation stamp replaces clearing two full grids per departing NPC.
typedef unsigned char u8;
typedef unsigned int u32;
enum {W=515, N=W*W};
float cost[N];
u8 restricted[N];
static int prev[N],heap[N],position[N];
static float price[N];
static double scores[N];
static u32 stamp[N],generation;
static int size;
static inline void put(int i,int v){heap[i]=v;position[v]=i;}
static inline void raise(int i,int v){
  while(i>0){
    int parent=(i-1)>>1;
    if(scores[v]>=scores[heap[parent]])break;
    put(i,heap[parent]);i=parent;
  }
  put(i,v);
}
static inline int pop(void){
  int best=heap[0],tail=heap[--size],i=0;
  while(2*i+1<size){
    int child=2*i+1;
    if(child+1<size&&scores[heap[child+1]]<scores[heap[child]])child++;
    if(scores[tail]<=scores[heap[child]])break;
    put(i,heap[child]);i=child;
  }
  if(size)put(i,tail);
  return best;
}
static inline int abs1(int x){return x<0?-x:x;}
static int origin,goal,mode,active;
int search(int start,int end,int publicOnly,int budget){
  if(active&&origin==start&&goal==end&&mode==publicOnly)goto resume;
  active=0;
  origin=start;goal=end;mode=publicOnly;
  if((u32)start>=N||(u32)end>=N||start==end||!cost[start])return 0;
  static const int dir[]={1,-1,W,-W,W+1,W-1,1-W,-W-1};
  if(!(generation+=2)){for(int i=0;i<N;i++)stamp[i]=0;generation=2;}
  size=1;put(0,start);price[start]=0;scores[start]=0;stamp[start]=generation;
resume:
  active=0;
  while(size){
    if(!budget--){active=1;return -1;}
    int here=pop();
    if(here==end){
      int n=0;
      for(int j=end;j!=start;j=prev[j])heap[n++]=j;
      return n;
    }
    stamp[here]=generation+1;
    int outside=publicOnly&&!restricted[here];
    for(int k=0;k<8;k++){
      int offset=dir[k],j=here+offset;
      if(stamp[j]==generation+1||!cost[j]||(outside&&restricted[j]))continue;
      if(k>=4){
        int step=offset<0?-W:W,a=here+step,b=j-step;
        if(!cost[a]||!cost[b]||(outside&&(restricted[a]||restricted[b])))continue;
      }
      double v=price[here]+(k>=4?1.41421356:1)*cost[j];
      int seen=stamp[j]==generation;
      if(seen&&v>=price[j])continue;
      int slot=seen?position[j]:size++;
      stamp[j]=generation;price[j]=(float)v;prev[j]=here;
      int dx=abs1(j%W-end%W),dy=abs1(j/W-end/W);
      scores[j]=(double)price[j]+(dx>dy?dx:dy)+.41421356*(dx<dy?dx:dy);
      raise(slot,j);
    }
  }
  return 0;
}
void invalidate(void){active=0;}
int route(int start,int end,int publicOnly){return search(start,end,publicOnly,N);}
int result(void){return (int)heap;}
