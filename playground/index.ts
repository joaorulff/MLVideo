import { MLVideo } from 'MLVideo';
import { Box, Pose, Trajectory } from 'MLVideo';

const COCO_KEYPOINT_NAME_TO_INDEX: Record<string, number> = {
    'nose': 0,
    'left_eye': 1,
    'right_eye': 2,
    'left_ear': 3,
    'right_ear': 4,
    'left_shoulder': 5,
    'right_shoulder': 6,
    'left_elbow': 7,
    'right_elbow': 8,
    'left_wrist': 9,
    'right_wrist': 10,
    'left_hip': 11,
    'right_hip': 12,
    'left_knee': 13,
    'right_knee': 14,
    'left_ankle': 15,
    'right_ankle': 16
};

const NUM_KEYPOINTS = Object.keys(COCO_KEYPOINT_NAME_TO_INDEX).length;

const main = async () => {

    const mainDiv: HTMLDivElement = <HTMLDivElement>document.getElementById('main-div');
    const video: MLVideo = new MLVideo( mainDiv );

    const mouseover = ( meta: any ) => {
        video.highlight_trajectory( trajectoriesToRender );

    } 

    const mouseout = ( meta: any ) => {
        video.highlight_trajectory( [] );
    } 

    const click = ( meta: any ) => {
        // console.log('Click', meta);
    }

    // await video.create_video( 'http://localhost:9000/park_3/sensor_1/left/left.mp4', {mouseover, mouseout, click}, './data/stereo.wav' );
    await video.create_video( './data/left_quarter.mp4', {mouseover, mouseout, click} );

    const request = await fetch('./data/trajectories.json');
    const detections = await request.json();

    const colors: string[] = ['#e41a1c', '#377eb8', '#984ea3', '#ff7f00', '#ffff33', '#a65628', '#f781bf', '#999999'];

    // EXAMPLE TRAJECTORY
    const trajectoryExample: any = detections['data'][1];

    let startFrameNumber: number = trajectoryExample['start_frame'];
    let endFrameNumber: number = trajectoryExample['end_frame'];

    const snippetLength: number = endFrameNumber - startFrameNumber + 1;

    const trajectoriesToRender: Trajectory[] = [];

    const posesToRender: Pose[] = Array.from({ length: snippetLength }, () => []);
    trajectoryExample['poses'].forEach( (pose: any) => {

        const index: number = pose.frame_number - startFrameNumber;
        if( index >= 0 && index < snippetLength ){
            const keypointArray: Pose = Array.from({ length: NUM_KEYPOINTS }, () => [0, 0]);
            pose.keypoints.forEach( (kp: any) => {
                const kpIndex = COCO_KEYPOINT_NAME_TO_INDEX[kp.keypoint_name];
                keypointArray[kpIndex] = [kp.keypoint_x, kp.keypoint_y];
            });
            posesToRender[index] = keypointArray;
        }

    });

    const boxesToRender: Box[] = Array.from({ length: snippetLength }, () => []);
    trajectoryExample['boxes'].forEach( (box: any) => {

        const index: number = box.frame_number - startFrameNumber;
        if( index >= 0 && index < snippetLength ){
            boxesToRender[index] = [box.left, box.top, box.right, box.bottom];
        }

    });

    trajectoriesToRender.push({
        poses: posesToRender,
        boxes: boxesToRender,
        meta: { color: colors[0], id: 0 }
    });

    video.set_range_data( [startFrameNumber, endFrameNumber], trajectoriesToRender );

    setTimeout( () => {
        video.play_range( [startFrameNumber, endFrameNumber] );
    }, 1000 )

    setTimeout( () => {
        video.pause_video();
    }, 2000 )

}

main();