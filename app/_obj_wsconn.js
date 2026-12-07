const WebSocket = require('ws');
const urltool = require('url');

const obj_clients_MAP = new Map();

class ConnObj {

    user = '';

    currentData = {};

    clients = new Set();

    constructor(usr) {
        this.user = usr;
    }

    broadcast(obj) {
        this.currentData = obj;
        let objstr = JSON.stringify(obj);//this.getBibleObjStr());
        this.clients.forEach((ws) => {
            if (ws.readyState === WebSocket.OPEN) { //print(`[send ${objstr} ${ws._socket.remoteAddress}]`); //print(`[send ${this.user} ${ws._socket.remoteAddress}]`);
                ws.send(objstr);
            } else {
                print(`[remove ${this.user} ${ws._socket.remoteAddress}]`);
                this.clients.delete(ws);
            }
        });
    }

    checkremoveClient() {
        this.clients.forEach((ws) => {
            if (ws.readyState != WebSocket.OPEN) {
                print(`[remove ${this.user} ${ws._socket.remoteAddress}]`);
                this.clients.delete(ws);
            }
        });
    }

    addClient2Map(ws) {
        this.checkremoveClient();
        this.clients.add(ws);
        ws.on('message', (message) => { //print('[from client: ' + message + ']');
            println(`[client ${this.user}: ${message}]`);
            ws.send(JSON.stringify({type : "Hello"}));//JSON.stringify(this.getBibleObjStr()));//'Whatsup client! -- from server');
        });
    }
}

function addClient2Map(user, ws) {
    let obj = getObj(user);
    obj.addClient2Map(ws);
}

function getObj(usr) {
    let obj = obj_clients_MAP.get(usr);
    if (obj) return obj;
    obj = new ConnObj(usr);
    obj_clients_MAP.set(usr, obj);
    return obj;
}

function handleBibleMsg(vol, chp, ver, db, filter, user) {
    return {
            type: "syncBible",
            vlm: vol,
            chp: chp,
            ver: ver,
            blank: db,
            user: user,
            filter: filter
        };
}



function synscripture(req, res) {
    let body = '';

    // 接收请求的数据
    req.on('data', (data) => {
        body += data;
    });

    // 请求数据接收完成后的处理
    req.on('end', () => {

        res.setHeader('Access-Control-Allow-Origin', '*');
        res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS, PUT, PATCH, DELETE');
        res.setHeader('Content-Type', 'application/json');

        // 解析请求数据
        const requestData = JSON.parse(body);

        let obj = getObj(requestData.user);
        res.end(JSON.stringify({ "state": "success" })); //res.end(JSON.stringify(queryResult));

        let jsonobj = handleBibleMsg(requestData.vlm, requestData.chp, requestData.ver, requestData.blank, requestData.filter, requestData.user);
        
        println(`[synscripture ${requestData.user} ${jsonobj.vlm}, ${jsonobj.chp}, ${jsonobj.ver}]`); //[Bible:' + volume +', '+ chapter + ', ' + verse + ',' + doblank + ']');
        
        obj.broadcast(jsonobj);

        if (process.send) {
            process.send(jsonobj);//JSON.stringify(jsonobj)); //obj.getBibleObjStr());
        }

    });
}

function syncFromWorker(msg) {
    let obj = getObj(msg.user);
    //println(`[syncFromWorker: ${msg}]`); //let jsonobj = handleBibleMsg(msg.vlm, msg.chp, msg.ver, msg.blank, msg.filter, msg.user);
    obj.broadcast(msg);//jsonobj);
}

function restorescripture(req, res) {
    let body = '';
    // 接收请求的数据
    req.on('data', (data) => {
        body += data;
    });

    // 请求数据接收完成后的处理
    req.on('end', () => {
        // 解析请求数据
        const requestData = JSON.parse(body);

        // 设置响应头
        res.setHeader('Content-Type', 'application/json');

        println(`[restorescripture ${requestData.user}]`);
        // 发送响应数据
        let obj = getObj(requestData.user);
        res.end(JSON.stringify(obj.currentData));

    });
}


function handleLyricsMsg(requestData) {
    return {
      type: "syncSong",
      user: requestData.user,
      song: requestData.song,
      phase: requestData.phase,
      line: requestData.line,
      blank: requestData.blank,
      filter: requestData.filter
    };
}

function synclyrics(req, res) {
  let body = '';
  // 接收请求的数据
  req.on('data', (data) => {
    body += data;
  });

  // 请求数据接收完成后的处理
  req.on('end', () => {
    // 解析请求数据
    const requestData = JSON.parse(body);
    //println(body);

    let obj = getObj(requestData.user);
    let jsonobj = handleLyricsMsg(requestData);//(requestData.song, requestData.phase, requestData.line, requestData.blank, requestData.filter);

    try {
      println(`<synclyrics ${requestData.user}: ${requestData.song[0][0]}, ${requestData.phase}, ${requestData.line}, ${requestData.blank}>`);
    } catch (err) {
      println(`<synclyrics: err ${requestData.phase}, ${requestData.line}, ${requestData.song_doblank}>`);
    }

    res.setHeader('Content-Type', 'application/json');

    // 发送响应数据
    res.end(JSON.stringify({ "state": "success" }));//res.end(JSON.stringify(queryResult));
    obj.broadcast(jsonobj);

    if (process.send) {
      process.send(jsonobj);
    }

  });
}


module.exports = {
    syncFromWorker,
    synscripture,
    synclyrics,
    restorescripture,
    addClient2Map
};

/*
function synscripture_get(url, res) {
    var requestData = urltool.parse(url, true).query;
    
    let obj = getObj(requestData.user);

    let jsonobj = handleBibleMsg(
        requestData.vlm, 
        requestData.chp, 
        requestData.ver, 
        requestData.blank, 
        requestData.filter, 
        requestData.user);
        
    println(`jkpan [synscripture_get ${jsonobj}]`); //[Bible:' + volume +', '+ chapter + ', ' + verse + ',' + doblank + ']');
        
    res.writeHead(200, { 'Content-Type': 'text/plain' });
    res.end('get done!\n');

    obj.broadcast(jsonobj);
}
*/


    //vlm = 1;
    //chp = 1;
    //ver = 1;
    //blank = 1;
    //user = '';

    //content = {};
    /*
    getSongObjStr() {
        return {
            type: "syncSong",
            user: this.user,
            song: this.content.song,
            phase: this.content.phase,
            line: this.content.line,
            blank: this.content.song_doblank, 
            //filter: this.filterword
        };
    }

    syncSong(song, phase, line, db, filter) {
        this.content.song = song;
        this.content.phase = phase;
        this.content.line = line;
        this.content.song_doblank = db;
        let obj = getSongObjStr();
        obj.filter = filter;
        return obj;
    }

    getBibleObjStr() {
        return {
            type: "syncBible",
            vlm: this.vlm,
            chp: this.chp,
            ver: this.ver,
            blank: this.blank,
            user: this.user,
            //filter: this.filterword
        };
    }
    
    syncBible(vol, chp, ver, db, filter) {

        this.vlm = vol;
        this.chp = chp;
        this.ver = ver;
        this.blank = db;
        //this.filterword = filter;

        let obj = getBibleObjStr();
        obj.filter = filter;

        return obj;
    }
    */
   /*
    synscripture_get(url, res) {

        var requestData = urltool.parse(url, true).query;

        let obj = this.syncBible(parseInt(requestData.vlm),
            parseInt(requestData.chp),
            parseInt(requestData.ver),
            parseInt(requestData.blank), requestData.filter);

        res.writeHead(200, { 'Content-Type': 'text/plain' });

        res.end('get done!\n');

        this.broadcast(obj);

        if (process.send) {
            process.send(obj);
        }

    }
    */
    


//obj end

/*
 export functions
*/


/*
function restorescripture(req, res) {
    let body = '';
    // 接收请求的数据
    req.on('data', (data) => {
        body += data;
    });

    // 请求数据接收完成后的处理
    req.on('end', () => {
        // 解析请求数据
        const requestData = JSON.parse(body);

        // 设置响应头
        res.setHeader('Content-Type', 'application/json');

        println(`[restorescripture ${requestData.user}]`);
        // 发送响应数据
        let obj = getObj(requestData.user);
        res.end(JSON.stringify(obj.getBibleObjStr()));

    });
}
*/

/*
function syncFromWorker(msg) {
  let obj = getObj(msg.user);
  println(`<syncFromWorker ${msg.user}>`);
  obj.syncData(msg.song, msg.phase, msg.line, msg.blank, msg.filter);
  obj.broadcast();
}

function syncFromWorker(msg) {
    let obj = getObj(msg.user);
    println(`[syncFromWorker ${msg.user}]`);
    //obj.syncData(msg.vlm, msg.chp, msg.ver, msg.blank, msg.filter);
    obj.broadcast(obj.syncBible(msg.vlm, msg.chp, msg.ver, msg.blank, msg.filter));
}
*/

/*
function synscripture(req, res) {
    let body = '';

    // 接收请求的数据
    req.on('data', (data) => {
        body += data;
    });

    // 请求数据接收完成后的处理
    req.on('end', () => {

        res.setHeader('Access-Control-Allow-Origin', '*');
        res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS, PUT, PATCH, DELETE');
        res.setHeader('Content-Type', 'application/json');

        // 解析请求数据
        const requestData = JSON.parse(body);

        let conn = getObj(requestData.user);
        let obj = conn.syncBible(requestData.vlm, requestData.chp, requestData.ver, requestData.blank, requestData.filter);
        res.end(JSON.stringify({ "state": "success" }));//res.end(JSON.stringify(queryResult));

        println(`[synscripture ${requestData.user}: ${obj.vlm}, ${obj.chp}, ${obj.ver}, ${obj.blank}]`);

        obj.broadcast(obj);

        if (process.send) {
            process.send(obj);
        }

    });
}

function synscripture_get(url, res) {
    var requestData = urltool.parse(url, true).query;
    let obj = getObj(requestData.user);
    obj.synscripture_get(url, res);
}

function getInfo() {
    let info = [];
    let i = 0;
    obj_clients_MAP.forEach((value, key) => {
        value.clients.forEach(function (client) {
            if (client.readyState === WebSocket.OPEN) {
                info[i] = `[${key}: ${client._socket.remoteAddress}]`;
                i++;
            }
        });
    });
    return info;
}
*/


