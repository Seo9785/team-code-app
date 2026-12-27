// 화면 사진이나 그림 파일 속 QR을 다른 프로그램(zbarimg)으로 읽는다. 없으면 has 가 false.
const{execFileSync}=require('child_process');let has=true;try{execFileSync('zbarimg',['--version'],{stdio:'pipe'})}catch(e){has=false}
const read=f=>{try{return execFileSync('zbarimg',['-q','--raw','-Sdisable','-Sqrcode.enable',f],{stdio:['ignore','pipe','ignore']}).toString().replace(/\n$/,'')}catch(e){return null}};
module.exports={has,read};
