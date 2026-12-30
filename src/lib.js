import * as T from 'three';
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js';
import * as SU from 'three/examples/jsm/utils/SkeletonUtils.js';
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import {RoomEnvironment} from 'three/examples/jsm/environments/RoomEnvironment.js';
window.THREE=Object.assign({},T,{GLTFLoader,cloneSkinned:(SU.SkeletonUtils||SU).clone,RoundedBoxGeometry,RoomEnvironment});
