import express from 'express';
import {AppError} from '../utils/errors.js';
const limit=2*1024*1024;
const read=express.raw({type:['multipart/form-data','text/csv'],inflate:false,limit:limit+8192});
export function csvUpload(req,res,next){
  read(req,res,async err=>{
    if(err)return next(new AppError('FILE_TOO_LARGE','CSV limit is 2 MB'));
    try{
      let bytes=req.body;
      if(req.is('multipart/form-data')){
        const form=await new Response(bytes,{headers:{'Content-Type':req.headers['content-type']}}).formData();
        const file=form.get('file');
        if([...form].length!==1||!file?.arrayBuffer)throw new Error();
        bytes=Buffer.from(await file.arrayBuffer());
      }
      if(!Buffer.isBuffer(bytes))throw new Error();
      if(bytes.length>limit)return next(new AppError('FILE_TOO_LARGE','CSV limit is 2 MB'));
      req.csv=new TextDecoder('utf-8',{fatal:true}).decode(bytes);return next();
    }catch{return next(new AppError('VALIDATION_ERROR','Select one UTF-8 CSV file'));}
  });
}
