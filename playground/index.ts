import { MLVideo } from '../src/index';
import { Box, Pose, Trajectory } from '../src/types';

const COCO_KEYPOINT_INDEXES = {
    0: 'nose',
    1: 'left_eye',
    2: 'right_eye',
    3: 'left_ear',
    4: 'right_ear',
    5: 'left_shoulder',
    6: 'right_shoulder',
    7: 'left_elbow',
    8: 'right_elbow',
    9: 'left_wrist',
    10: 'right_wrist',
    11: 'left_hip',
    12: 'right_hip',
    13: 'left_knee',
    14: 'right_knee',
    15: 'left_ankle',
    16: 'right_ankle'
}

const dimensions: string[] = ['x', 'y'];

const main = async () => {

    const mainDiv: HTMLDivElement = <HTMLDivElement>document.getElementById('main-div');
    const video: MLVideo = new MLVideo( mainDiv );

    const mouseover = ( meta: any ) => {
        video.highlight_trajectory( [trajectoriesToRender[meta.id]] );
    } 

    const mouseout = ( meta: any ) => {
        video.highlight_trajectory( [] );
    } 

    const click = ( meta: any ) => {
        console.log('Click', meta);
    }

    // await video.create_video( 'http://localhost:9000/park_3/sensor_1/left/left.mp4', {mouseover, mouseout, click}, './data/stereo.wav' );
    await video.create_video( './data/right.mp4', {mouseover, mouseout, click}, './data/stereo.wav' );

    const request = await fetch('./data/track_test.json');
    const detections = await request.json();

    const startFrameNumber: number = 3100;
    const endFrameNumber: number = 3340;

    const snippetLength: number = endFrameNumber - startFrameNumber;

    const colors: string[] = ['#e41a1c', '#377eb8', '#984ea3', '#ff7f00', '#ffff33', '#a65628', '#f781bf', '#999999'];

    // new approach
    const trajectoriesToRender2: any[] = [];
    detections.forEach( (trajectory: any, tindex: number) => {

        const currentTrajectory: any = { id: Math.random(), boxes: [], poses: [] };
        trajectory.boxes.forEach( (box: any) => {

            const currentBox: Box = [
                box.left,
                box.top,
                box.right,
                box.bottom
            ];
            currentTrajectory.push( { frame_number: box.frame_number, box: currentBox } );

        })

        trajectoriesToRender2.push(currentTrajectory);

    });


    const trajectoriesToRender: Trajectory[] = [];
    detections.forEach( (trajectory: any, tindex: number) => {

        const boxesToRender: Box[] = Array(snippetLength).fill([]);
        const posesToRender: Pose[] = Array(snippetLength).fill([]);

        const currentTrajectoryBoxes: any[] = trajectory.boxes;
        const currentTrajectoryPoses: any[] = trajectory.poses;

        currentTrajectoryBoxes.sort( (a: any, b: any) => a.frame_number - b.frame_number );
        currentTrajectoryPoses.sort( (a: any, b: any) => a.frame_number - b.frame_number );

        let boxFramePointer: number = 0;    
        let poseFramePointer: number = 0;

        while( boxFramePointer < currentTrajectoryBoxes.length && startFrameNumber > currentTrajectoryBoxes[boxFramePointer].frame_number ){   
            boxFramePointer++;
        }

        while( poseFramePointer < currentTrajectoryPoses.length && startFrameNumber > currentTrajectoryPoses[poseFramePointer].frame_number ){
            poseFramePointer++;
        }

        for(let frameNumber = startFrameNumber; frameNumber <= endFrameNumber; frameNumber++){

            const index: number = frameNumber - startFrameNumber;
            
            if( boxFramePointer < currentTrajectoryBoxes.length && frameNumber == currentTrajectoryBoxes[boxFramePointer].frame_number  ){
                boxesToRender[index] = [
                    currentTrajectoryBoxes[boxFramePointer].left,
                    currentTrajectoryBoxes[boxFramePointer].top,   
                    currentTrajectoryBoxes[boxFramePointer].right,
                    currentTrajectoryBoxes[boxFramePointer].bottom
                ];
                boxFramePointer++;
            }

            if( poseFramePointer < currentTrajectoryPoses.length && frameNumber == currentTrajectoryPoses[poseFramePointer].frame_number ){

                const currentPoseKeypoints: Pose = [];
                for (const [key, value] of Object.entries(COCO_KEYPOINT_INDEXES)) {
    
                    const keypointCoord: number[] = [];
                    dimensions.forEach( (d: string) => { 
                        const currentKey: string = `${value}_${d}`;
                        keypointCoord.push(currentTrajectoryPoses[poseFramePointer][currentKey]);
                    });
                    currentPoseKeypoints.push( keypointCoord );
    
                }

                posesToRender[index] = currentPoseKeypoints;
                poseFramePointer++;
            }

        }
        
        trajectoriesToRender.push( { poses: posesToRender, boxes: boxesToRender, meta: { color: colors[Math.floor(Math.random()*8)], id: tindex } } );

    })

    video.set_range_data( [startFrameNumber, endFrameNumber], trajectoriesToRender );

    setTimeout( () => {
        video.play_range( [startFrameNumber - 200, endFrameNumber + 100]);
    }, 1000 )    

}



main();