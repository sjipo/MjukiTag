export function markerPrefix(line,index,lines){
 if(line.marker==='bullet')return '• ';
 if(line.marker==='check')return '✓ ';
 if(line.marker==='empty')return '□ ';
 if(line.marker==='number'){let n=1;for(let i=index-1;i>=0&&lines[i]?.marker==='number';i--)n++;return n+'. ';}
 return '';
}
export function displayedText(line,index,lines){return markerPrefix(line,index,lines)+(line.text||'');}
