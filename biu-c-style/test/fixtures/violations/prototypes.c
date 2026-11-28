/*****************
 * Name: Test
 * ID: 1
 * Assignment: fixture
 *****************/
#include <stdio.h>

/* Has a prototype */
int withPrototype(int number);

int main(void)
{
    return withPrototype(1) + withoutPrototype(2) + lateProto(1);
}

/* Defined without any prototype */
int withoutPrototype(int number) //>> 4.0.5
{
    return number;
}

/* Prototype placed too late */
int lateProto(int number); //>> 4.0.5

/* Defined after its late prototype */
int lateProto(int number)
{
    return number;
}

int withPrototype(int number)
{
    return number;
}
