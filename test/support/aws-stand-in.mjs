// Stands in for the AWS CLI calls of scripts/release/publish-aws.mjs: a directory for the bucket, with each object's
// headers in headers.jsonl, and kvs.json for the key value store. Where fail.txt names a part of a destination, a copy
// to it stores half of its files and then fails, as a lost connection does.
import { appendFileSync, cpSync, existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { argv, env, exit, stdout } from 'node:process'

const root = env.AWS_STAND_IN
const args = argv.slice(2)
const option = name => args.includes(name) ? args[args.indexOf(name) + 1] : undefined
const object = url => join(root, 'bucket', url.replace('s3://bucket/', ''))
const filesIn = directory => existsSync(directory)
  ? readdirSync(directory, { recursive: true, withFileTypes: true }).filter(entry => entry.isFile())
    .map(entry => join(entry.parentPath, entry.name).slice(directory.length + 1)).sort() : []
const command = args.slice(0, 2).join(' ')

if (command === 'cloudformation describe-stacks')
  stdout.write(JSON.stringify([{ OutputKey: 'Bucket', OutputValue: 'bucket' }, { OutputKey: 'Store', OutputValue: 'store' }]))
else if (command === 's3 cp' && args[3] === '-') stdout.write(readFileSync(object(args[2])))
else if (command === 's3 cp') {
  const [, , from, to] = args
  const fails = existsSync(join(root, 'fail.txt')) && to.includes(readFileSync(join(root, 'fail.txt'), 'utf8'))
  const files = filesIn(from)
  for (const path of fails ? files.slice(0, Math.floor(files.length / 2)) : files) {
    mkdirSync(dirname(object(to + path)), { recursive: true })
    cpSync(join(from, path), object(to + path))
    appendFileSync(join(root, 'headers.jsonl'), JSON.stringify({
      key: (to + path).replace('s3://bucket/', ''),
      type: option('--content-type'), cache: option('--cache-control'), encoding: option('--content-encoding'),
    }) + '\n')
  }
  if (fails) exit(1)
} else if (command === 's3api list-objects-v2') {
  // S3 matches the start of a key, not a directory.
  const prefix = option('--prefix')
  const directory = prefix.slice(0, prefix.lastIndexOf('/'))
  const keys = filesIn(join(root, 'bucket', directory)).map(path => directory + '/' + path).filter(key => key.startsWith(prefix))
  stdout.write(JSON.stringify(keys.length ? keys : null))
} else if (command === 'cloudfront-keyvaluestore describe-key-value-store') stdout.write('{"ETag":"1"}')
else if (command === 'cloudfront-keyvaluestore update-keys') {
  const file = join(root, 'kvs.json')
  const values = JSON.parse(readFileSync(file, 'utf8'))
  for (const { Key, Value } of JSON.parse(option('--puts'))) values[Key] = Value
  writeFileSync(file, JSON.stringify(values))
} else throw new Error('Unexpected AWS command: ' + args.join(' '))
