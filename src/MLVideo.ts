import {DOMUtils} from './utils/dom.utils';

// types
import { Box, Pose, Trajectory } from './types';

// external
import * as d3 from 'd3';

export class MLVideo {

    public videoContainer!: HTMLDivElement;
    public video!: HTMLVideoElement;
    public audio: HTMLAudioElement | null = null;
    public svg!: d3.Selection<any,any,any,any>;

    public poseGroup!: d3.Selection<any,any,any,any>;
    public boxesGroup!: d3.Selection<any,any,any,any>;

    public dataRange: [number, number] = [0, 0];
    public playRange: [number, number] = [0, 0];

    // trajectory refs
    public trajectories: Trajectory[] = [];

    // objects visibility
    public poseVisibility: boolean = true;
    public boundingboxVisibility: boolean = true;

    // constants
    public rangeScale: 'FRAME' | 'SECONDS' = 'FRAME';
    public frameRate: number = 14.4;
    
    public SKELETON: [number, number][] = [
        [1, 3], [1, 0], [2, 4], [2, 0], [0, 5], [0, 6], [5, 7], [7, 9], [6, 8], [8, 10], [5, 11], [6, 12], [11, 12],
        [11, 13], [13, 15], [12, 14], [14, 16]
    ];

    // scales
    private xScale!: d3.ScaleLinear<any, any>;
    private yScale!: d3.ScaleLinear<any, any>;

    // callbacks
    public callbacks: any = {}

    constructor( public container: HTMLDivElement ){}    

    public set_range_data( range: [number, number], trajectories: any ): void {
        
        // saving trajectory refs 
        this.trajectories = trajectories;

        // setting range
        this.dataRange = range;

        // stopping video and positioning track
        this.video.pause();
        this.video.currentTime = range[0]/this.frameRate;

    }

    public play_range( range: [number, number] ): void {

        this.playRange = range;

        this.video.currentTime = this.playRange[0]/this.frameRate;
        
        if( this.audio ){
            this.audio.currentTime = this.playRange[0]/this.frameRate;
            this.audio.play();
        }

        this.video.play();
    }

    public stop_video(): void {
        
        this.video.pause();
        this.audio?.pause();

        // clearing render
        this.update_poses([]);
        this.update_bounding_boxes([]);

        // setting video current time to initial
        this.video.currentTime = this.playRange[0]/this.frameRate;
        if( this.audio ) this.audio.currentTime = this.playRange[0]/this.frameRate;
    }

    public pause_video(): void {

        this.video.pause();
        this.audio?.pause();

    }
    
    public highlight_trajectory( trajectories: Trajectory[] ): void {

        if( !this.video.paused ) return;

        const trajectoryGroups = this.poseGroup
            .selectAll('.highlight-trajectory-group')
            .data( trajectories )
            .join(
                enter => enter
                    .append('g')
                    .attr('class', 'highlight-trajectory-group')
                    .attr('transform', 'translate(0,0)')
                    .style("stroke", ( trajectory: Trajectory ) => {

                        if( 'color' in trajectory.meta ){
                            return trajectory.meta.color;
                        }   
                        return '#4daf4a';
                    }),
                update => update
                    .style("stroke", ( trajectory: Trajectory ) => {

                        if( 'color' in trajectory.meta ){
                            return trajectory.meta.color;
                        }   
                        return '#4daf4a';
                    }),
                exit => exit.remove()
        )

        const trajectoryPoseGroups = trajectoryGroups
            .selectAll('.highlight-trajectory-pose-group')
            .data( (trajectory: Trajectory) => trajectory.poses )
            .join(
                enter => enter
                    .append('g')
                    .attr('class', 'highlight-trajectory-pose-group')
                    .attr('transform', 'translate(0,0)'),
                update => update,
                exit => exit.remove()
        )

        const poseBones = trajectoryPoseGroups
            .selectAll('.highlight-trajectory-bone')
            .data( (pose: Pose) => {
                
                const bones: number[][][] = [];
                this.SKELETON.forEach( (boneJoint: [number, number]) => {

                    if( pose.length == 0 ){
                        return [];
                    }

                    if( 
                        pose[boneJoint[0]][0] !== 0 && 
                        pose[boneJoint[0]][1] !== 0 &&
                        pose[boneJoint[1]][0] !== 0 &&
                        pose[boneJoint[1]][1] !== 0 ){

                            const bone: number[][] = [ pose[boneJoint[0]], pose[boneJoint[1]] ];
                            bones.push( bone );
                    }
                })

                return bones;

            }).join(
                enter => enter
                    .append('line')
                    .attr('class', 'highlight-trajectory-bone')
                    .attr('x1', (coord: number[][]) => this.xScale(coord[0][0]) )
                    .attr('y1', (coord: number[][]) => this.xScale(coord[0][1]) )
                    .attr('x2', (coord: number[][]) => this.yScale(coord[1][0]) )
                    .attr('y2', (coord: number[][]) => this.xScale(coord[1][1]) )
                    .attr('opacity', 0.3)
                    .style("stroke-width", 4)
                    ,
                update => update  
                    .attr('x1', (coord: number[][]) => this.xScale(coord[0][0]) )
                    .attr('y1', (coord: number[][]) => this.xScale(coord[0][1]) )
                    .attr('x2', (coord: number[][]) => this.yScale(coord[1][0]) )
                    .attr('y2', (coord: number[][]) => this.xScale(coord[1][1]) ),
                exit => exit.remove()

            )

    }

    private update( event: Event ): void {

        if( !this.video || this.video.paused ){
            return;
        }

        let currentTime: number = this.video.currentTime;
        if( this.rangeScale == 'FRAME' ){
            currentTime = currentTime*this.frameRate;
        }

        if( currentTime > this.playRange[1] ){
            this.stop_video();

            if( 'playended' in this.callbacks ){
                this.callbacks['playended']();
            }

            return;
        }
        
        const index: number = Math.ceil(currentTime - this.dataRange[0]);

        // if the index is less than 0, it will try to render all the provided data, crashing the application.
        // It happens because currentTime start as something slightly smaller than the initial timestamp.
        // Ex: if I set the timestamp to start at frame 400, currentTime might be 399.999. This is because the frame rate precision.
        if( index < 0 ){
            return;
        }

        const frameBoxes: {vertices: Box, meta?: any}[] = [];
        this.trajectories.forEach( (trajectory: {poses: Pose[], boxes: Box[], meta: any}) => {

            if( trajectory.boxes.length > index ){
                frameBoxes.push( {vertices: trajectory.boxes[index], meta: trajectory.meta} );
            }

        });

        // if( this.poseVisibility ) this.update_poses( framePoses );            
        if( this.boundingboxVisibility ) this.update_bounding_boxes( frameBoxes );

    }

    private update_bounding_boxes( boxes: {vertices: Box, meta?: any}[] ): void {

        const boxGroups = this.svg
            .selectAll('.box-group')
            .data( boxes )
            .join(
                enter => enter
                    .append('g')
                    .attr('class', 'box-group')
                    .attr('transform', 'translate(0,0)')
                    .attr('opacity', (box: {vertices: Box, meta?: any}, index: number) => 0.3 )
                    .attr('fill', (box: {vertices: Box, meta?: any}, index: number) => {
                        if( 'color' in box.meta ){
                            return box.meta.color;
                        }
                        return `#999999`;
                    } )

                    .on( 'click', (event: PointerEvent, b: {vertices: Box, meta?: any}) => {

                        if( 'mouseover' in this.callbacks ){
                            this.callbacks['click']( b.meta );
                        }

                        d3.select(<any>event.currentTarget).style('stroke-dasharray', 10)

                    })

                    .on( 'mouseover', (event: PointerEvent, b: {vertices: Box, meta?: any}) => {

                        if( 'mouseover' in this.callbacks ){
                            this.callbacks['mouseover']( b.meta );
                        }

                        d3.select(<any>event.currentTarget).attr('opacity', 0.6)

                    })

                    .on( 'mouseout', (event: PointerEvent,  b: {vertices: Box, meta?: any}) => {

                        if( 'mouseout' in this.callbacks ){
                            this.callbacks['mouseout']( b.meta );
                        }

                        d3.select(<any>event.currentTarget).attr('opacity', 0.3)
                    })
                    .style('cursor', 'pointer'),
                update => update,
                exit => exit.remove()
        )

        const boxElements = boxGroups
            .selectAll('.box-rect')
            .data( (box: {vertices: Box, meta?: any}) => {   
                return [box.vertices]
            })
            .join(
                enter => enter
                    .append('rect')
                    .attr('class', 'box-rect')
                    .attr('x', (points: number[]) =>  this.xScale(points[0]) )
                    .attr('y', (points: number[]) => this.yScale(points[1]) )
                    .attr('rx', 10)
                    .attr('ry', 10)
                    .attr('width', (points: number[]) => this.xScale(points[2] - points[0]) )
                    .attr('height', (points: number[]) => this.yScale(points[3] - points[1])),
                update => update  
                    .attr('x', (points: number[]) =>  this.xScale(points[0]) )
                    .attr('y', (points: number[]) => this.yScale(points[1]) )
                    .attr('width', (points: number[]) => this.xScale(points[2] - points[0]) )
                    .attr('height', (points: number[]) => this.yScale(points[3] - points[1])),
                exit => exit.remove()
            )
    }

    private update_poses( poses: Pose[] ): void {

        const poseGroups = this.poseGroup
            .selectAll('.pose-group')
            .data( poses )
            .join(
                enter => enter
                    .append('g')
                    .attr('class', 'pose-group')
                    .attr('transform', 'translate(0,0)'),
                update => update,
                exit => exit.remove()
        )

        const poseBones = poseGroups
            .selectAll('.pose-bone')
            .data( (pose: Pose) => {
                
                const bones: number[][][] = [];
                this.SKELETON.forEach( (boneJoint: [number, number]) => {

                    if( pose.length == 0 ){
                        return [];
                    }

                    if( 
                        pose[boneJoint[0]][0] !== 0 && 
                        pose[boneJoint[0]][1] !== 0 &&
                        pose[boneJoint[1]][0] !== 0 &&
                        pose[boneJoint[1]][1] !== 0 ){

                            const bone: number[][] = [ pose[boneJoint[0]], pose[boneJoint[1]] ];
                            bones.push( bone );
                    }
                })

                return bones;
            })
            .join(
                enter => enter
                    .append('line')
                    .attr('class', 'pose-bone')
                    .attr('x1', (coord: number[][]) => this.xScale(coord[0][0]) )
                    .attr('y1', (coord: number[][]) => this.xScale(coord[0][1]) )
                    .attr('x2', (coord: number[][]) => this.yScale(coord[1][0]) )
                    .attr('y2', (coord: number[][]) => this.xScale(coord[1][1]) )
                    .style("stroke", '#4daf4a')
                    .style("stroke-width", 4),
                update => update  
                    .attr('x1', (coord: number[][]) => this.xScale(coord[0][0]) )
                    .attr('y1', (coord: number[][]) => this.xScale(coord[0][1]) )
                    .attr('x2', (coord: number[][]) => this.yScale(coord[1][0]) )
                    .attr('y2', (coord: number[][]) => this.xScale(coord[1][1]) ),
                exit => exit.remove()

        )

    }

    public destroy_video(): void {

        while (this.container.firstChild) {
            if( this.container.lastChild )
            this.container.removeChild(this.container.lastChild);
          }

    }

    public async create_video( videoPath: string, callbacks: any = {}, audioPath: string | null = null ): Promise<void> {

        // creating video inside the container
        this.video = await DOMUtils.create_video( videoPath, {'ontimeupdate': (event: Event) => this.update(event)} );
        this.audio = audioPath ? await DOMUtils.create_audio( audioPath ) : null;

        // setting container size
        const containerSize: {width: number, height: number} = DOMUtils.get_video_container_size( this.video.videoWidth, this.video.videoHeight, this.container.clientWidth, this.container.clientHeight );
        
        const videoWrapper: HTMLDivElement = DOMUtils.append_div( this.container, '100%', '100%', '#000000' );
        this.videoContainer = DOMUtils.append_div( videoWrapper, `${containerSize.width}px`, `${containerSize.height}px` );
        this.videoContainer.append(this.video);

        // creating SVG
        this.svg = DOMUtils.create_svg( this.videoContainer );

        // creating trajectory highlight group
        this.poseGroup = DOMUtils.create_group( this.svg );
        this.boxesGroup = DOMUtils.create_group( this.svg );

        // creating scales
        this.xScale = d3.scaleLinear().domain([0,this.video.videoWidth]).range([0,this.video.offsetWidth]);
        this.yScale = d3.scaleLinear().domain([0,this.video.videoHeight]).range([0,this.video.offsetHeight]);

        // saving callbacks
        this.callbacks = callbacks;

    }



}