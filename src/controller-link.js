// Sends the chosen light bar color to a real DualSense over WebHID (Chrome and Edge on
// desktop). Report layout follows the Linux hid-playstation driver. Only the light bar
// fields are flagged as valid, so the controller ignores the rest of the report.
const SONY=0x054c,PRODUCTS=[0x0ce6,0x0df2]; // DualSense, DualSense Edge
const COMMON_SIZE=47;

export const hidSupported=()=>typeof navigator!=='undefined'&&'hid' in navigator;

export function lightBarPayload(hex,{setup=false}={}){
  const data=new Uint8Array(COMMON_SIZE),color=parseInt(hex.slice(1),16);
  data[1]=0x04;                        // valid_flag1: light bar color
  if(setup){data[38]=0x02;data[41]=0x02;} // valid_flag2 + setup: end the startup animation
  data[44]=color>>16;data[45]=color>>8&255;data[46]=color&255;
  return data;
}

export function crc32(bytes){
  let crc=0xffffffff;
  for(const byte of bytes){
    crc^=byte;
    for(let bit=0;bit<8;bit++)crc=crc>>>1^(crc&1?0xedb88320:0);
  }
  return (crc^0xffffffff)>>>0;
}

/** Bluetooth wraps the same payload in report 0x31 with a sequence number and checksum. */
export function bluetoothReport(payload,sequence){
  const data=new Uint8Array(77);
  data[0]=(sequence&15)<<4;data[1]=0x10;data.set(payload,2);
  new DataView(data.buffer).setUint32(73,crc32([0xa2,0x31,...data.subarray(0,73)]),true);
  return data;
}

export function createControllerLink(onChange){
  let device=null,sequence=0,wanted=null,sending=false;
  // Bluetooth controllers expose the large 0x31 report; USB ones only 0x02.
  const bluetooth=()=>device.collections.some(collection=>collection.outputReports?.some(report=>report.reportId===0x31));
  const deliver=payload=>bluetooth()?device.sendReport(0x31,bluetoothReport(payload,sequence++)):device.sendReport(0x02,payload);
  function drop(message=''){device=null;wanted=null;onChange({connected:false,name:'',message});}
  async function attach(next,hex){
    if(!next.opened)await next.open();
    device=next;
    await deliver(lightBarPayload(hex,{setup:true}));
    onChange({connected:true,name:next.productName||'DualSense',message:''});
  }
  const onDisconnect=event=>{if(event.device===device)drop('Controller disconnected.');};
  if(hidSupported())navigator.hid.addEventListener('disconnect',onDisconnect);
  return {
    async connect(hex){
      const [next]=await navigator.hid.requestDevice({filters:PRODUCTS.map(productId=>({vendorId:SONY,productId}))});
      if(!next)return false;
      try{await attach(next,hex);}catch(error){drop();throw error;}
      return true;
    },
    /** Coalesces rapid changes, such as dragging a color picker, into the latest color. */
    async setColor(hex){
      if(!device)return;
      wanted=hex;
      if(sending)return;
      sending=true;
      try{while(device&&wanted){const color=wanted;wanted=null;await deliver(lightBarPayload(color));}}
      catch(error){console.error(error);drop('The controller stopped responding. Reconnect to try again.');}
      finally{sending=false;}
    },
    async disconnect(){const open=device;drop();try{await open?.close();}catch{}},
    dispose(){if(hidSupported())navigator.hid.removeEventListener('disconnect',onDisconnect);device?.close?.().catch(()=>{});device=null;},
  };
}
