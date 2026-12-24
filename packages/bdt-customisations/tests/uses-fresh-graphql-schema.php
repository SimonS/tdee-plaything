<?php

namespace bdt;

trait UsesFreshGraphQLSchema
{
    public function set_up()
    {
        parent::set_up();
        \WPGraphQL::clear_schema();
    }
}
