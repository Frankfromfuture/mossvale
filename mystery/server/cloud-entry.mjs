import {readCloudProvider} from './cloud-provider.mjs';
import {configure} from './provider.mjs';

try{
 const provider=await readCloudProvider();
 configure(async()=>provider);
 await import('./main.mjs');
}catch{
 console.error('Mystery cloud configuration could not be loaded.');process.exit(1);
}
