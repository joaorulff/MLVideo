const path = require('path');
const HtmlWebpackPlugin = require('html-webpack-plugin');

module.exports = {
    
    mode: 'development',

    entry: {
        mlvideo: path.resolve(__dirname, '../playground/index.ts')
    },

    module: {
        rules: [
            {
                test: /\.ts?$/,
                use: {
                    loader: 'ts-loader',
                    options: {
                        configFile: path.resolve(__dirname, '../playground/tsconfig.json')
                    }
                },
                exclude: /node_modules/,
            }
        ]
    },
    
    plugins: [ new HtmlWebpackPlugin(
        {
            title: 'web-image-utils',
            filename: 'index.html',
            template: path.resolve(__dirname, '../playground/index.html')
        }
    )],
    
    resolve: {
        extensions: ['.ts', '.js'],
        extensionAlias: {
            '.js': ['.ts', '.js']
        },
        alias: {
            'MLVideo': path.resolve(__dirname, '../src')
        }
    },
    
    // output: {
    //     path: path.resolve(__dirname, '../playground/dist'),
    //     filename: '[name].js' 
    // },
    
    devServer: {

        static: {
            directory: path.resolve(__dirname, '../playground')
        },

        port: 4000,
        open: true,
        hot: true,
        compress: true,
        historyApiFallback: true
    }
}