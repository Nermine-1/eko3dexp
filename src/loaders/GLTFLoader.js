/**
 * GLTF/GLB Loader for Three.js
 * Loads generated 3D models from Hunyuan3D
 */

import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

const loader = new GLTFLoader();

/**
 * Load GLB model from blob
 * @param {Blob} glbBlob - GLB file blob
 * @returns {Promise<THREE.Group>} - Loaded 3D model
 */
export async function loadGLBFromBlob(glbBlob) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    
    reader.onload = (event) => {
      const arrayBuffer = event.target.result;
      
      loader.parse(
        arrayBuffer,
        '',
        (gltf) => {
          console.log('[GLTFLoader] Model loaded successfully');
          
          // Get the scene/model
          const model = gltf.scene;
          
          // Center and scale the model
          const box = new THREE.Box3().setFromObject(model);
          const center = box.getCenter(new THREE.Vector3());
          const size = box.getSize(new THREE.Vector3());
          
          // Center the model
          model.position.sub(center);
          
          // Scale to fit (normalize to ~1 unit)
          const maxDim = Math.max(size.x, size.y, size.z);
          const scale = 0.8 / maxDim; // Scale to 0.8 units
          model.scale.setScalar(scale);
          
          // Ensure materials are properly configured
          model.traverse((child) => {
            if (child.isMesh) {
              child.castShadow = true;
              child.receiveShadow = true;
              
              // Ensure proper material rendering
              if (child.material) {
                child.material.needsUpdate = true;
              }
            }
          });
          
          console.log('[GLTFLoader] Model prepared:', {
            originalSize: size,
            scale: scale,
            vertices: countVertices(model)
          });
          
          resolve(model);
        },
        (error) => {
          console.error('[GLTFLoader] Parse error:', error);
          reject(error);
        }
      );
    };
    
    reader.onerror = (error) => {
      console.error('[GLTFLoader] FileReader error:', error);
      reject(error);
    };
    
    reader.readAsArrayBuffer(glbBlob);
  });
}

/**
 * Count vertices in a model (for debugging)
 */
function countVertices(object) {
  let count = 0;
  object.traverse((child) => {
    if (child.isMesh && child.geometry) {
      count += child.geometry.attributes.position?.count || 0;
    }
  });
  return count;
}

/**
 * Load GLB from URL
 */
export function loadGLBFromURL(url) {
  return new Promise((resolve, reject) => {
    loader.load(
      url,
      (gltf) => {
        const model = gltf.scene;
        
        // Center and scale
        const box = new THREE.Box3().setFromObject(model);
        const center = box.getCenter(new THREE.Vector3());
        const size = box.getSize(new THREE.Vector3());
        
        model.position.sub(center);
        const maxDim = Math.max(size.x, size.y, size.z);
        model.scale.setScalar(0.8 / maxDim);
        
        resolve(model);
      },
      undefined,
      reject
    );
  });
}
