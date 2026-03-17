import * as d3 from 'd3';

export class DOMUtils {

    /*
    *   
    * 
    */

    public static get_video_container_size( videoWidth: number, videoHeight: number, containerWidth: number, containerHeight: number ): {width: number, height: number} {

        const videoAspectRatio: number = videoWidth/videoHeight;
        const containerAspectRatio: number = containerWidth/containerHeight;

        if( containerAspectRatio >= videoAspectRatio ){
            const height: number = containerHeight;
            const width: number =  (videoWidth * containerHeight)/videoHeight;
            return {width, height};
        }

        const width: number = containerWidth;
        const height: number =  (containerWidth * videoHeight)/videoWidth;

        return {width, height};
    }

    public static append_div( container: HTMLDivElement, width: string, height: string, color: string = '#000000' ): HTMLDivElement {

        const wrapper = document.createElement('div');

        wrapper.style.width = width;
        wrapper.style.height = height;
        wrapper.style.position = 'relative';
        wrapper.style.display = 'flex';
        wrapper.style.justifyContent = 'center';
        wrapper.style.alignItems = 'center';
        wrapper.style.backgroundColor = color;

        container.append( wrapper );

        return wrapper;
    }
    
    public static create_svg( container: HTMLElement, zindex: number = 1, width?: number, height?: number ): d3.Selection<any,any,any,any> {
        
        // container dimensions
        let svgWidth: number = width ? width : container.clientWidth;
        let svgHeight: number = height ? height : container.clientHeight;

         // creating svg
        return d3.select(container)
            .append('svg')
            .style('position', 'absolute')
            .style('top', 0)
            .style('left', 0)
            .attr('width', svgWidth)
            .attr('height', svgHeight)
            .style('z-index', zindex);

    }

    public static create_group( 

        svg: d3.Selection<SVGSVGElement, unknown , null, undefined>): d3.Selection<SVGGElement, unknown , null, undefined> {
        
        // creating group
        const group: d3.Selection<SVGGElement, unknown , null, undefined> = 
                svg.append('g');

        return group;
    }

    public static async create_video( videoPath: string, callbacks: any = {} ): Promise<HTMLVideoElement> {

        // This functions preloads the entire video before creating the video tag.
        // Ref: https://developer.chrome.com/blog/play-request-was-interrupted

        // const videoTag: HTMLVideoElement = document.createElement('video');
        // videoTag.load();
        // videoTag.preload = 'auto'; // Preload the video to ensure it's ready to play
        
        // console.log('Fetching')
        // fetch(videoPath).then( response => {
        //     console.log(response);
        // })

        // const videoContent = await fetch(videoPath); 
        // const blob: Blob = await videoContent.blob();
        // const objectURL: string = URL.createObjectURL(blob);
        // videoTag.src = objectURL;


        return new Promise( (resolve, reject) => {

            const video: HTMLVideoElement = document.createElement('video');
            video.src = videoPath;
                
            // setting video styles
            video.style.width = '100%';
            video.style.height = '100%';
            video.style.objectFit = 'contain';
            video.controls = false;
            video.muted = true;
            
            setInterval( () => {
                if( 'ontimeupdate' in callbacks ){
                    callbacks['ontimeupdate']();
                }
            }, 100)
            
            video.onloadeddata = () => {
                resolve(video);
            }

        });


    }

    public static async create_audio( audioPath: string ): Promise<HTMLAudioElement> {

        const audioTag: HTMLAudioElement = document.createElement('audio');
        audioTag.load();

        const audioContent = await fetch(audioPath); 
        const blob: Blob = await audioContent.blob();
        const objectURL: string = URL.createObjectURL(blob);

        audioTag.src = objectURL;

        return audioTag;
        
    }



}