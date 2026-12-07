'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
module.exports=async function({github,context,core}){
 const dir=path.resolve(__dirname,'../builds'),info=JSON.parse(fs.readFileSync(path.join(dir,'release-info.json'),'utf8'));
 assert.equal(context.repo.owner,'CarrotLouis');assert.equal(context.repo.repo,'jp-furigana');
 const repo={owner:context.repo.owner,repo:context.repo.repo},tag='plus-v'+info.version;
 let release;try{release=(await github.rest.repos.getReleaseByTag({...repo,tag})).data;}catch(error){if(error.status!==404)throw error;}
 const body=[
  'Plus '+info.version+' 改善日语歌词中其他文字的括号注音。',
  '',
  '- 把 `N（ニュートン）` 或 `Newton（ニュートン）` 的片假名移到整个词上方，隐藏括号，不改变相邻歌词。',
  '- 同样识别天城文等其他文字，例如 `पद्म（パドマ）`。保留原词的组合符号，避免 RNP 逐字模式把一个注音词拆开。',
  '- 常见和声（如 `（ラララ）`）仍保留。人工纠音保持最高优先级。',
  '',
  '安装更新后重启网易云。请只启用 Plus 或原版中的一个；缓存和人工纠音 JSON 可继续使用，无需重新获取。完整说明与本地文件/网络行为见 [README](https://github.com/CarrotLouis/jp-furigana/tree/standalone) 和 [分发说明](https://github.com/CarrotLouis/jp-furigana/blob/standalone/docs/distribution.md)。',
  '',
  '- [编译与测试记录]('+info.workflow+')',
  '- [正式源码](https://github.com/CarrotLouis/jp-furigana/tree/'+info.publicationCommit+')',
  '- [构建输入](https://github.com/CarrotLouis/jp-furigana/tree/'+info.sourceCommit+')',
  '- 原生组件由 GitHub Actions 从公开 C# 源码编译；下载包与商店跟踪分支逐文件校验。',
  ''
 ].join('\n');
 let ref;try{ref=(await github.rest.git.getRef({...repo,ref:'tags/'+tag})).data;}catch(error){if(error.status!==404)throw error;ref=(await github.rest.git.createRef({...repo,ref:'refs/tags/'+tag,sha:info.publicationCommit})).data;}
 assert.equal(ref.object.sha,info.publicationCommit,'Release tag must identify the published tree');
 if(!release)release=(await github.rest.repos.createRelease({...repo,tag_name:tag,target_commitish:info.publicationCommit,name:'日语歌词振假名 Plus '+info.version,body,draft:true,prerelease:false})).data;
 const assets=(await github.rest.repos.listReleaseAssets({...repo,release_id:release.id})).data;
 for(const name of [info.packageName,'SHA256SUMS.txt']){
  const data=fs.readFileSync(path.join(dir,name)),digest='sha256:'+require('node:crypto').createHash('sha256').update(data).digest('hex'),existing=assets.find(a=>a.name===name);
  if(existing){if(existing.digest===digest)continue;if(!release.draft)throw Error('Refusing to overwrite an existing published asset: '+name);await github.rest.repos.deleteReleaseAsset({...repo,asset_id:existing.id});}
  await github.rest.repos.uploadReleaseAsset({...repo,release_id:release.id,name,data,headers:{'content-type':'application/octet-stream','content-length':data.length}});
 }
 if(release.draft)await github.rest.repos.updateRelease({...repo,release_id:release.id,draft:false,prerelease:false});
 core.info('Published '+release.html_url);
};
